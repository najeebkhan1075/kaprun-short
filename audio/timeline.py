# Kaprun Funicular Fire picture/sound timeline. DUR is measured voice.wav.
import json, os, wave
FPS=30
_HERE=os.path.dirname(os.path.abspath(__file__)); ROOT=os.path.dirname(_HERE)
VOICE=os.path.join(ROOT,"voice","voice.wav")
def _voice_dur():
    with wave.open(VOICE,"rb") as w: return w.getnframes()/w.getframerate()
DUR=_voice_dur(); TOTAL=int(round(DUR*FPS)); fr=lambda f:f/FPS
WORDS=json.load(open(os.path.join(ROOT,"voice","words.json"),encoding="utf-8"))
def word_start(word,occurrence=0):
    return float([w for w in WORDS if w["word"]==word][occurrence]["start"])
def word_end(word,occurrence=0):
    return float([w for w in WORDS if w["word"]==word][occurrence]["end"])
SENT={0:0.0,1:5.081,2:11.981,3:15.383,4:20.212,5:25.545,6:29.339,7:32.237,8:34.240,9:38.593,10:43.283,11:48.168,12:50.618,13:52.957,14:57.282,15:59.397,16:62.267}
HOOK_END=SENT[1]; SETTING_END=SENT[2]; HOOP=SENT[2]; SLIP=18.397
BURST=SENT[8]; BURST_SENT=SENT[9]; BLAST=SENT[9]; WALL=SENT[4]
GALLONS=SENT[7]; WAVE=SENT[10]; TEA=SENT[1]; WAKE=SENT[16]; SNAP=SENT[12]
DIED2=SENT[16]; LUCKILY=SENT[8]; UNLUCKY=SENT[9]; VAT=SENT[10]; HOOPS=SENT[10]
STRAIN=45.388; BALLOON=SENT[15]; POP=60.6; AFTER=SENT[11]; CENTURY=SENT[16]
THEATRE=SENT[16]; STILL=SENT[16]; END=DUR
QUAKE=SENT[12]  # "In all, one hundred and fifty-five people died." music dead stop
DROPOUT_START=QUAKE; RETURN=SENT[13]; CRASH=SNAP; BOWL_ANALOGY=SENT[10]; LAKE=SENT[16]
SECTIONS=[("hook",0.0,HOOK_END),("setting",HOOK_END,SETTING_END),("action",SETTING_END,BOWL_ANALOGY),("bowl",BOWL_ANALOGY,AFTER),("consequence",AFTER,QUAKE),("dropout",QUAKE,RETURN),("return",RETURN,LAKE),("callback",LAKE,DUR)]
def words(path): return json.load(open(path,encoding="utf-8"))
