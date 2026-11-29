"""Optional local image-model review of actual candidate frames.

Frame descriptions are model observations, not verified game-event labels.
No model weights are downloaded or images sent to a hosted provider.
"""
import base64
import hashlib
import json
import subprocess
import threading
import time
import urllib.request
import uuid
from pathlib import Path
OLLAMA='http://127.0.0.1:11434'
def clean_description(answer):
    try:
        decoded=json.loads(answer)
        if isinstance(decoded,dict) and isinstance(decoded.get('description'),str):answer=decoded['description']
    except (ValueError,TypeError):pass
    return str(answer).strip()[:1200]

def model():
    try:
        models=json.load(urllib.request.urlopen(OLLAMA+'/api/tags',timeout=3))['models']
        # Tested backend: installed Gemma4 supports completion + images. The installed
        # moondream tag rejects /api/generate and must not be advertised as working.
        for row in models:
            if not row['name'].startswith('gemma4:'):continue
            capabilities=row.get('capabilities')
            if capabilities is None:
                request=urllib.request.Request(OLLAMA+'/api/show',json.dumps({'model':row['name']}).encode(),{'Content-Type':'application/json'})
                capabilities=json.load(urllib.request.urlopen(request,timeout=3)).get('capabilities',[])
            if 'vision' in capabilities and 'completion' in capabilities:return row['name']
        return None
    except Exception:return None

def describe(name,jpeg):
    import smart
    prompt=('Bu oyun/video karesinde yalnızca görünür olanı tek kısa cümleyle betimle. '
            'Webcam yüzlerini, altyazıları, HUD ve arayüz metnini yok say. Bir aracı/nesneyi yalnızca netse adlandır. '
            'Bir hikâye, niyet, sonuç veya kareler arası bir olay çıkarsama. Boş veya belirsizse bunu söyle.')
    payload=smart._payload(name,prompt,110,0)
    payload.pop('format',None)
    payload['images']=[base64.b64encode(jpeg).decode()]
    req=urllib.request.Request(OLLAMA+'/api/generate',json.dumps(payload).encode(),{'Content-Type':'application/json'})
    answer=clean_description(json.load(urllib.request.urlopen(req,timeout=120)).get('response',''))
    if not answer:raise ValueError('Görsel model bir açıklama döndürmedi.')
    return answer[:1200]


def inspect_facecam(source, at, box, name, reaction=False):
    """Check one small crop locally. Uncertain responses never override geometry."""
    import smart
    w,h,x,y=(min(1,max(0,float(box[k]))) for k in ('w','h','x','y'))
    w=min(w,1-x);h=min(h,1-y)
    if min(w,h)<.01:return {'facecam':'unclear','reaction':'unclear'}
    vf=f'crop=iw*{w:.6f}:ih*{h:.6f}:iw*{x:.6f}:ih*{y:.6f},scale=320:-2'
    jpeg=subprocess.check_output(
        ['ffmpeg','-nostdin','-v','error','-ss',str(at),'-i',str(source),'-frames:v','1','-vf',vf,'-f','image2pipe','-vcodec','mjpeg','-'],
        timeout=12,
    )
    if not jpeg:return {'facecam':'unclear','reaction':'unclear'}
    prompt=('Bu kırpım, bir webcam videosunda görünen gerçek bir kişi mi? Oyun karakterleri, logolar ve avatarlar sayılmaz. '
            'Yalnızca facecam alanıyla JSON döndür: yes, no veya unclear. ')
    if reaction:
        prompt+='Ayrıca reaction alanını da döndür: laugh, surprise, neutral veya unclear. Yalnızca bu karedeki görünür ifadeyi kullan.'
    payload=smart._payload(name,prompt,80,0)
    payload['images']=[base64.b64encode(jpeg).decode()]
    request=urllib.request.Request(OLLAMA+'/api/generate',json.dumps(payload).encode(),{'Content-Type':'application/json'})
    reply=json.load(urllib.request.urlopen(request,timeout=45)).get('response','')
    try:result=json.loads(reply)
    except (TypeError,ValueError):result={}
    if not isinstance(result,dict):result={}
    facecam=str(result.get('facecam','')).lower()
    mood=str(result.get('reaction','')).lower()
    return {'facecam':facecam if facecam in ('yes','no') else 'unclear',
            'reaction':mood if facecam=='yes' and mood in ('laugh','surprise','neutral') else 'unclear'}

def review(source,start,duration,data,report=lambda text:None):
    name=model()
    if not name:raise ValueError('Görsel inceleme için Ollama üzerinde uyumlu bir yerel Gemma4 görüntü modeli kurun.')
    frames=[];times=[]
    for fraction in (.15,.5,.85):
        at=start+duration*fraction
        image=subprocess.check_output(['ffmpeg','-v','error','-ss',str(at),'-i',str(source),'-frames:v','1','-vf','scale=640:-2','-f','image2pipe','-vcodec','mjpeg','-'],timeout=60)
        if not image:raise ValueError('Görsel inceleme kareleri çıkarılamadı.')
        frames.append(image);times.append(round(at,3))
    key=hashlib.sha256(name.encode()+b'visual-v1'+json.dumps(times).encode()+b''.join(frames)).hexdigest();folder=data/'vision'/key;path=folder/'review.json'
    if path.exists():
        cached=json.loads(path.read_text(encoding='utf-8'))
        for frame in cached['frames']:frame['description']=clean_description(frame['description'])
        return {**cached,'cached':True}
    folder.mkdir(parents=True,exist_ok=True);observations=[];began=time.monotonic()
    for i,(at,jpeg) in enumerate(zip(times,frames)):
        report(f'Görsel kare yerel olarak okunuyor {i+1}/3…')
        description=describe(name,jpeg);(folder/(str(i)+'.jpg')).write_bytes(jpeg)
        observations.append({'time':at,'description':description,'image':f'/vision/frame/{key}/{i}'})
    result={'key':key,'model':name,'frames':observations,'seconds':round(time.monotonic()-began,2),'cached':False}
    temp=path.with_suffix('.'+uuid.uuid4().hex+'.tmp');temp.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8');temp.replace(path)
    return result

def attach(app,data,state,probe):
    from fastapi import HTTPException
    from fastapi.responses import FileResponse
    @app.get('/vision/status')
    def status():return {'model':model(),'local':True,'automatic_download':False}
    @app.get('/vision/frame/{key}/{index}')
    def frame(key:str,index:int):
        if len(key)!=64 or any(c not in '0123456789abcdef' for c in key) or index not in (0,1,2):raise HTTPException(404)
        path=data/'vision'/key/(str(index)+'.jpg')
        if not path.exists():raise HTTPException(404)
        return FileResponse(path,media_type='image/jpeg')
    @app.post('/vision/review')
    def request(body:dict):
        name=str(body.get('id',''))
        if not name.isalnum() or not (data/(name+'.mp4')).exists():raise HTTPException(400,'Load a source video first.')
        try:
            import math
            start,end=float(body.get('start',0)),float(body['end']);duration=float(probe(data/(name+'.mp4'))['duration'])
            if not all(map(math.isfinite,(start,end))) or not 0<=start<end<=duration+.1 or end-start>600:raise ValueError('On dakikadan kısa bir kaynak bölüm seçin.')
        except (ValueError,TypeError,KeyError) as error:raise HTTPException(400,str(error))
        if not model():raise HTTPException(409,'Uyumlu bir yerel Gemma4 görüntü modeli yok.')
        job=uuid.uuid4().hex;state[job]={'status':'running','message':'Yerel görsel inceleme başlıyor…'}
        def work():
            try:state[job]={'status':'done','review':review(data/(name+'.mp4'),start,end-start,data,lambda text:state[job].update(message=text))}
            except Exception as error:state[job]={'status':'error','error':str(error)[-500:]}
        threading.Thread(target=work,daemon=True).start();return {'job':job}
