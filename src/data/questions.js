export const fee = '0.0001';
export const wordCount = text => text.trim().match(/\S+/gu)?.length ?? 0;
export const validQuestion = text => typeof text==='string' && text.length<=16000 &&
  wordCount(text)>0 && wordCount(text)<=250;

export function replyMessage(origin, project, id, text, issued) {
  return ['Light of Hope Guide · Publish a public developer reply',origin,
    'Project: '+project,'Question: '+id,'Issued: '+issued,'',text.trim()].join('\n');
}
