export const fee = '0.0001';
export const wordCount = text => text.trim().match(/\S+/gu)?.length ?? 0;
export const validQuestion = text => typeof text==='string' && text.length<=16000 &&
  wordCount(text)>0 && wordCount(text)<=250;

export function replyMessage(origin, project, id, text, issued, learn) {
  return ['Light of Hope Guide · Publish a public developer reply',origin,
    'Project: '+project,'Question: '+id,'Issued: '+issued,...(typeof learn==='boolean'?['Available to Intelligence: '+(learn?'yes':'no')]:[]),'',text.trim()].join('\n');
}



export function filterThreads(threads, query='', status='all') {
  const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return threads.filter(row=>(status==='all'||(status==='answered'?!!row.reply:!row.reply)) &&
    terms.every(term=>[row.text,row.reply?.text,row.name].filter(Boolean).join(' ').toLowerCase().includes(term)));
}
