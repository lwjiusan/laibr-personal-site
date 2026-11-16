"""Prepare the user's supplied audio and static lyric books; no network requests."""
from pathlib import Path
import re,json,shutil,hashlib,subprocess,argparse
ROOT=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('media_root',type=Path,help='Folder containing upload/, mp3-batch/output/, and ncm-convert/output/')
WORK=parser.parse_args().media_root
items=[
 ('jiju-shifei','几句是非','Vansdaddy / COOZI','几句是非-Vansdaddy-COOZI.mp3','Vansdaddy,COOZI - 几句是非.lrc'),
 ('butterflies','Butterflies','艾志恒Asen / Maikon Flocka Flame','Butterflies-Asen-Maikon-Flocka-Flame.mp3','艾志恒Asen,Maikon Flocka Flame - Butterflies.lrc'),
 ('ai','唉（u say）','张方钊','唉-张方钊.mp3','张方钊 - 唉.lrc'),
 ('you-dian-jiaolv','我有点焦虑','张方钊 / 刘思鉴','我有点焦虑-张方钊-刘思鉴.mp3','张方钊,刘思鉴 - 我有点焦虑.lrc'),
 ('priceless','Priceless (Interlude)','GALI',None,'GALI - Priceless (Interlude）.lrc'),
 ('zaozhuang-yiye','枣庄一夜','华云龙KLE','枣庄一夜-华云龙KLE.mp3','华云龙KLE - 枣庄一夜.lrc'),
 ('atlantis-heart','亚特兰蒂斯之心','GALI','亚特兰蒂斯之心-GALI.mp3','GALI - 亚特兰蒂斯之心.lrc'),
]
def lyric_book(source):
    credits=[];lines=[]
    for raw in source.read_text(encoding='utf-8-sig').splitlines():
        if raw.startswith('{'):
            obj=json.loads(raw)
            value=''.join(str(c.get('tx','')) for c in obj.get('c',[]) if isinstance(c,dict)).strip()
            if value:credits.append(value)
            continue
        if re.match(r'^\[(?:ti|ar|al|by|offset|length|re|ve):',raw,re.I):continue
        clean=re.sub(r'\[\d{1,3}:\d{2}(?:[.:]\d+)?\]','',raw).strip()
        if clean or (lines and lines[-1]):lines.append(clean)
    while lines and not lines[-1]:lines.pop()
    assert lines,source.name
    return credits,lines

target=ROOT/'dist/assets/music';target.mkdir(parents=True,exist_ok=True)
tracks=[]
for slug,title,artist,audio_name,lrc_name in items:
    source=WORK/'mp3-batch/output'/audio_name if audio_name else WORK/'ncm-convert/output/GALI-Priceless-Interlude.mp3'
    output=target/(slug+'.mp3');shutil.copyfile(source,output)
    assert hashlib.sha256(source.read_bytes()).digest()==hashlib.sha256(output.read_bytes()).digest()
    probe=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','json',str(output)],text=True))
    credits,lines=lyric_book(WORK/'upload'/lrc_name)
    tracks.append({'id':slug,'title':title,'artist':artist,'audio':'assets/music/'+slug+'.mp3','duration':float(probe['format']['duration']),'credits':credits,'lyrics':lines})
    print(json.dumps({'track':title,'lyric_lines':len(lines),'credits':len(credits),'audio_bytes':output.stat().st_size},ensure_ascii=False))
(ROOT/'dist/assets/music/tracks.json').write_text(json.dumps(tracks,ensure_ascii=False,indent=2),encoding='utf-8')
