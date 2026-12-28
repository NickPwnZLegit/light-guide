import {useEffect,useState} from 'react'
const today=()=>new Date().toISOString().slice(0,10)
export default function useChatDay(){
 const [day,setDay]=useState(today)
 useEffect(()=>{
   const check=()=>setDay(today())
   const timer=setTimeout(check,86400000-Date.now()%86400000+10)
   document.addEventListener('visibilitychange',check)
   return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',check)}
 },[day])
 return day
}
