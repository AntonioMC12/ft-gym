import {useEffect,useId,useRef} from 'react'
import {Button,SelectRow} from '../../components/ui.jsx'

// Shared by center areas and member profiles; the caller owns permissions and navigation.
export default function CenterWorkspace({label,options,value,onChange,children,slider=false}){
  const panelId=useId(),navRef=useRef(null)
  useEffect(()=>{if(slider)navRef.current?.querySelector('[aria-current=page]')?.scrollIntoView?.({block:'nearest',inline:'nearest'})},[slider,value])
  return <div className={"centers-workspace"+(slider?" centers-workspace-slider":"")}>
    <nav ref={navRef} className="centers-workspace-nav" aria-label={label}>
      <div className="centers-workspace-desktop-nav">{options.map(option=><Button key={option.value} type="button" aria-current={value===option.value?'page':undefined} aria-controls={panelId} onClick={()=>{if(option.value!==value)onChange(option.value)}}>{option.label}</Button>)}</div>
      {!slider&&<div className="centers-workspace-mobile-nav"><SelectRow title={label} value={value} options={options} onChange={option=>{if(option!==value)onChange(option)}}/></div>}
    </nav>
    <div id={panelId} className="centers-workspace-content">{children}</div>
  </div>
}
