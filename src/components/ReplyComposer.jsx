import React from 'react';

export default function ReplyComposer({label='Public answer',value,onChange,learn,onLearn,busy,onSubmit,onCancel,admin=false}) {
  return <form className="qa-reply-form" onSubmit={e=>{e.preventDefault();onSubmit()}}>
    <label className="qa-field">{label}
      <textarea rows={4} maxLength={16000} placeholder="Write a helpful public answer…" value={value} onChange={e=>onChange(e.target.value)} disabled={busy} required/>
    </label>
    <label className="qa-learning">
      <input type="checkbox" checked={learn} onChange={e=>onLearn(e.target.checked)} disabled={busy}/>
      <span><strong>Let Intelligence learn from this answer</strong><small>Use this public answer as a dated source in future free and advanced AI responses.</small></span>
    </label>
    <div className="qa-actions">
      <button className="qa-primary" type="submit" disabled={busy||!value.trim()}>{busy?'Publishing…':admin?'Publish admin answer · Free':'Sign & reply · Free'}</button>
      {onCancel&&<button type="button" onClick={onCancel} disabled={busy}>Cancel</button>}
    </div>
  </form>;
}
