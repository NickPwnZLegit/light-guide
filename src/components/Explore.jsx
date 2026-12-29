import React from 'react'
import {Search,ArrowUpRight,MessageCircle,BookOpen} from 'lucide-react'
import {projects} from '../data/projects'
import {categories} from '../data/categories'
import './explore.css'

const listed=projects.filter(p=>p.listingType==='lightchain-hub')
const groups=categories.filter(c=>listed.some(p=>p.categoryIds.includes(c.id)))
const labels=new Map(groups.map(c=>[c.id,c.name]))

export function filterDirectory({query,category,order}){
  const words=query.trim().toLowerCase().split(/\s+/)
  const matches=listed.filter(p=>{
    if(category&&!p.categoryIds.includes(category))return false
    const terms=[p.name,p.summary,p.description,...p.categoryIds,...p.categoryIds.map(id=>labels.get(id))].join(' ').toLowerCase()
    return words.every(word=>terms.includes(word))
  })
  if(order==='az'||order==='za')matches.sort((a,b)=>a.name.localeCompare(b.name)*(order==='az'?1:-1))
  return matches
}

export default function Explore({filters,setFilters}){
  const matches=filterDirectory(filters)
  const update=change=>setFilters(previous=>({...previous,...change}))
  return <main className="page-wrap dapp-directory">
    <header>
      <span className="eyebrow">Lightchain ecosystem</span>
      <h1>Explore dApps</h1>
      <div className="directory-controls">
        <label><Search size={18} aria-hidden="true"/>
          <input type="search" value={filters.query} onChange={e=>update({query:e.target.value})}
            aria-label="Search the directory" placeholder="Search dApps or topics"/>
        </label>
        <select aria-label="Category" value={filters.category} onChange={e=>update({category:e.target.value})}>
          <option value="">All categories</option>
          {groups.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Sort dApps" value={filters.order} onChange={e=>update({order:e.target.value})}>
          <option value="hub">Hub order</option><option value="az">A–Z</option><option value="za">Z–A</option>
        </select>
      </div>
      <div className="directory-result">
        <span role="status">{matches.length} of {listed.length} dApps</span>
        { (filters.query||filters.category||filters.order!=='hub') &&
          <button onClick={()=>setFilters({query:'',category:'',order:'hub'})}>Reset filters</button> }
      </div>
    </header>
    {!matches.length&&<p>No dApps match. Try a different name or category.</p>}
    <div className="directory-list">
      {matches.map(p=><article key={p.id}>
        <div className="directory-title">
          <h2>{p.name}</h2>
          {p.website&&<a href={p.website} target="_blank" rel="noopener noreferrer" aria-label={'Visit '+p.name}>Visit <ArrowUpRight size={15}/></a>}
        </div>
        <p>{p.summary}</p>
        <div className="directory-actions">
          <a href={'#project/'+p.id} aria-label={'Learn more about '+p.name}><BookOpen size={15}/>Learn more</a>
          <a href={'#project/'+p.id+'/qa'} aria-label={'Ask the Devs about '+p.name}><MessageCircle size={15}/>Ask the Devs</a>
          {p.id==='filament'&&<a href="#forge">Launched &amp; graduated tokens →</a>}
        </div>
      </article>)}
    </div>
  </main>
}
