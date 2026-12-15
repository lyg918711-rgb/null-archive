// Embedded scenes own their input. The host validates the frame and maps the exit to a level.
export function sideExit(source,type,label,near){
  const button=document.createElement('button');
  button.type='button';
  button.className='chip';
  button.textContent='E · '+label;
  button.style.cssText='position:fixed;bottom:22%;left:50%;transform:translateX(-50%);padding:10px 16px;max-width:90%;width:max-content;background:#291e21;color:#ffebc7;border:1px solid #efbb81;z-index:3';
  button.hidden=true;
  document.body.append(button);
  let sent=false;
  function leave(){
    if(sent||!near())return;
    sent=true;button.hidden=true;
    parent.postMessage({source,type},location.origin);
  }
  button.onclick=leave;
  addEventListener('keydown',event=>{if(event.code==='KeyE'&&!event.repeat)leave();});
  return ()=>{button.hidden=sent||!near();};
}
