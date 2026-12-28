#!/usr/bin/env python3
# いちばん新しい日記（はてな）から、「いまの日記」に出す一文を拾って ima.json に書く。
# 許した言葉（ok-words.txt）だけでできた文しか通さないので、知らない人の名前や店の名前は通らない。
import re,html,sys,json,urllib.request,xml.etree.ElementTree as ET
NG=re.compile(r'さん|くん|ちゃん|さま|しょうへい|ぬまっち|おなら|飲ん|つらい|くるしい|しにたい|だめだ|[&＆]|[A-Za-zＡ-Ｚａ-ｚ@＠]|[「」『』]|\d{3,}')
RUN=re.compile(r'[一-龥々〆ヶ]+|[ァ-ヴー]{2,}')
def lines(body):
  body=re.sub(r'<blockquote.*?</blockquote>','',body,flags=re.S)
  body=re.sub(r'<(br|/p|/li|/div)[^>]*>','\n',body)
  return [x.strip() for x in html.unescape(re.sub(r'<[^>]+>','',body)).split('\n') if x.strip()]
def pick(body,ok):
  for l in lines(body):
    if l.startswith('▼'): continue
    for s in re.findall(r'[^。！？!?]+[。！？!?]*',l):
      s=s.strip()
      if 7<=len(s)<=60 and not NG.search(s) and re.search(r'[。！？!?]$',s) and all(r in ok for r in RUN.findall(s)): return s

if __name__=='__main__':
  import pathlib
  ok=set((pathlib.Path(__file__).parent/'ok-words.txt').read_text(encoding='utf8').split('\n'))
  q=urllib.request.Request('https://numaken.hatenadiary.com/rss',headers={'User-Agent':'curl/8'})
  x=next(ET.fromstring(urllib.request.urlopen(q,timeout=30).read()).iter('item'))
  t=lambda k:x.find(k).text or ''
  json.dump({'title':t('title'),'u':t('link'),'t':pick(t('description'),ok) or ''},open(sys.argv[1],'w',encoding='utf8'),ensure_ascii=False)
