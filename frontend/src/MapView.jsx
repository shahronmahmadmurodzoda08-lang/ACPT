import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "leaflet.markercluster";
import "leaflet.markercluster/dist/MarkerCluster.css";
import "leaflet.markercluster/dist/MarkerCluster.Default.css";

const OVERPASS = [
  "https://overpass-api.de/api/interpreter",
  "https://overpass.kumi.systems/api/interpreter"
];
const TAJIKISTAN_BOUNDS = L.latLngBounds([[36.5,67.2],[41.2,75.5]]);
const TYPES = [
  {id:"all",label:"Ҳама",icon:"◈"},
  {id:"school",label:"Мактабҳо",icon:"🎓"},
  {id:"university",label:"Донишгоҳҳо",icon:"🏛"},
  {id:"police",label:"Милитсия",icon:"🚓"},
  {id:"government",label:"Муассисаҳои давлатӣ",icon:"🏢"},
  {id:"health",label:"Беморхонаҳо",icon:"🏥"},
  {id:"fire",label:"Хадамоти оташнишонӣ",icon:"🚒"},
  {id:"construction",label:"Сохтмон",icon:"🏗"},
  {id:"settlement",label:"Шаҳрҳо ва ноҳияҳо",icon:"📍"}
];
const STYLE = {
  school:{color:"#3988ff",label:"Мактаб"},
  university:{color:"#8067e8",label:"Донишгоҳ"},
  police:{color:"#2688c9",label:"Милитсия"},
  government:{color:"#20a58b",label:"Муассисаи давлатӣ"},
  health:{color:"#dc6574",label:"Тандурустӣ"},
  fire:{color:"#e58b3c",label:"Оташнишонӣ"},
  construction:{color:"#d7a53a",label:"Сохтмон"},
  settlement:{color:"#8b9aab",label:"Аҳолинишин"}
};
function classify(t={}) {
  if(t.amenity==="school"||t.building==="school") return "school";
  if(t.amenity==="university"||t.amenity==="college") return "university";
  if(t.amenity==="police") return "police";
  if(t.amenity==="hospital"||t.amenity==="clinic"||t.amenity==="doctors") return "health";
  if(t.amenity==="fire_station") return "fire";
  if(t.landuse==="construction"||t.building==="construction"||t.construction) return "construction";
  if(t.office==="government"||t.government||t.amenity==="townhall"||t.amenity==="courthouse"||t.amenity==="embassy"||t.amenity==="public_building"||t.building==="government"||t.building==="public") return "government";
  if(t.amenity==="public_building"||t.office==="administrative"||t.building==="public"||t.boundary==="administrative") return "settlement";
  if(t.place && ["city","town","village","municipality","district","suburb"].includes(t.place)) return "settlement";
  return null;
}
function queryFor(b, zoom) {
  const box = `${b.getSouth()},${b.getWest()},${b.getNorth()},${b.getEast()}`;
  if(zoom < 9) return `[out:json][timeout:35];(nwr["place"~"^(city|town|village|municipality|suburb)$"](${box});relation["boundary"="administrative"]["admin_level"~"^(4|6|7|8)$"](${box}););out center tags;`;
  return `[out:json][timeout:35];(nwr["amenity"~"^(school|university|college|police|hospital|clinic|doctors|fire_station|townhall|courthouse|embassy)$"](${box});nwr["office"~"^(government|administrative)$"](${box});nwr["government"](${box});nwr["amenity"="public_building"](${box});nwr["building"~"^(government|public|school|construction)$"](${box});nwr["landuse"="construction"](${box});nwr["construction"](${box});nwr["place"~"^(city|town|village|municipality|suburb)$"](${box}););out center tags;`;
}
export default function RiskMap() {
  const host=useRef(null), mapRef=useRef(null), markersRef=useRef(null), abortRef=useRef(null), timerRef=useRef(null), cacheRef=useRef(new Map()), requestRef=useRef(0);
  const [type,setType]=useState("all"), [items,setItems]=useState([]), [loading,setLoading]=useState(false), [error,setError]=useState(""), [zoom,setZoom]=useState(6), [query,setQuery]=useState(""), [count,setCount]=useState(0);
  const typeRef=useRef("all");
  useEffect(()=>{
    if(!host.current||mapRef.current) return;
    const map=L.map(host.current,{zoomControl:false,preferCanvas:true,minZoom:6,maxZoom:19,maxBounds:TAJIKISTAN_BOUNDS,maxBoundsViscosity:1,zoomSnap:0.5}).fitBounds(TAJIKISTAN_BOUNDS,{padding:[12,12]});
    L.control.zoom({position:"bottomright"}).addTo(map);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>'}).addTo(map);
    const boundaryLayer=L.geoJSON(null,{style:feature=>({color:feature?.properties?.code?"#e1ad58":"#f0c66c",weight:feature?.properties?.code?1.5:2.8,opacity:.95,fillColor:"#d5a84e",fillOpacity:.035,dashArray:feature?.properties?.code?"4 4":null}),onEachFeature:(feature,layer)=>{const name=feature?.properties?.name?.tg||feature?.properties?.name?.ru||feature?.properties?.name||"Тоҷикистон";layer.bindTooltip(String(name),{sticky:true,direction:"center",className:"acpt-region-tooltip"});}}).addTo(map);
    fetch("https://havo.tj/api/v1/regions/outline").then(r=>{if(!r.ok)throw new Error("boundary");return r.json();}).then(g=>{if(g?.geometry)boundaryLayer.addData(g);}).catch(()=>{});
    fetch("https://havo.tj/api/v1/regions").then(r=>{if(!r.ok)throw new Error("regions");return r.json();}).then(g=>{if(g?.features?.length)boundaryLayer.addData(g);}).catch(()=>{});
    fetch("https://havo.tj/api/v1/districts").then(r=>{if(!r.ok)throw new Error("districts");return r.json();}).then(g=>{if(g?.features?.length){const districts=L.geoJSON(g,{style:{color:"#8ca8c8",weight:1,opacity:.65,fillColor:"#6b91bb",fillOpacity:.025,dashArray:"3 5"},onEachFeature:(feature,layer)=>{const n=feature?.properties?.name?.tg||feature?.properties?.name?.ru||"Ноҳия";layer.bindTooltip(String(n),{sticky:true,className:"acpt-region-tooltip"});}});districts.addTo(map);}}).catch(()=>{});
    const group=L.markerClusterGroup({chunkedLoading:true,showCoverageOnHover:false,maxClusterRadius:48,disableClusteringAtZoom:14});
    map.addLayer(group); mapRef.current=map; markersRef.current=group;
    const refresh=()=>{setZoom(map.getZoom());clearTimeout(timerRef.current);timerRef.current=setTimeout(()=>load(map,typeRef.current),350);};
    map.on("moveend",refresh); refresh();
    return ()=>{clearTimeout(timerRef.current);abortRef.current?.abort();map.off();map.remove();mapRef.current=null;};
  },[]);
  async function load(map,typeFilter) {
    const requestId=++requestRef.current;
    abortRef.current?.abort();
    const z=map.getZoom();
    if(z<7){setLoading(false);setItems([]);setError("Барои дидани маҳаллаҳо ва муассисаҳо харитаро наздиктар кунед.");markersRef.current?.clearLayers();return;}
    if(z<9&&typeFilter!=="all"&&typeFilter!=="settlement"){setLoading(false);setItems([]);setError("Барои дидани ин навъи муассисаҳо то сатҳи шаҳр ё маҳалла наздик кунед (масштаб 9+).");markersRef.current?.clearLayers();return;}
    const bounds=map.getBounds(), key=[z, bounds.getSouth().toFixed(2),bounds.getWest().toFixed(2),bounds.getNorth().toFixed(2),bounds.getEast().toFixed(2)].join(":");
    if(cacheRef.current.has(key)){setLoading(false);draw(cacheRef.current.get(key),typeFilter);return;}
    const controller=new AbortController();abortRef.current=controller;
    setLoading(true);setError("");
    try {
      const body="data="+encodeURIComponent(queryFor(bounds,z));
      let data=null,lastError=null;
      for(const endpoint of OVERPASS){try{const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded;charset=UTF-8"},body,signal:controller.signal});if(!res.ok)throw new Error("OSM "+res.status);data=await res.json();break;}catch(e){if(e.name==="AbortError")throw e;lastError=e;}}
      if(!data)throw lastError||new Error("Манбаи харита дастрас нест");
      const normalized=(data.elements||[]).map(el=>{
        const tags=el.tags||{},kind=classify(tags);if(!kind)return null;
        const lat=el.lat??el.center?.lat,lon=el.lon??el.center?.lon;if(!Number.isFinite(lat)||!Number.isFinite(lon))return null;
        const name=tags["name:tg"]||tags.name||tags["name:ru"]||tags.official_name||"Номи сабт нашудааст";
        return {id:el.type+"/"+el.id,kind,name,lat,lon,tags,url:"https://www.openstreetmap.org/"+el.type+"/"+el.id};
      }).filter(Boolean);
      cacheRef.current.set(key,normalized);
      if(requestId===requestRef.current)draw(normalized,typeFilter);
    } catch(e){if(e.name!=="AbortError"&&requestId===requestRef.current)setError("Маълумоти OpenStreetMap ҳоло дастрас нест. Каме баъд аз нав кӯшиш кунед.");}
    finally{if(requestId===requestRef.current)setLoading(false);}
  }
  function draw(data,filter) {
    const group=markersRef.current;if(!group)return;group.clearLayers();
    const visible=data.filter(x=>filter==="all"||x.kind===filter);
    visible.forEach(x=>{
      const st=STYLE[x.kind], icon=L.divIcon({className:"acpt-map-marker-wrap",html:`<span class="acpt-map-marker" style="--marker-color:${st.color}">${x.kind==="school"?"S":x.kind==="university"?"U":x.kind==="police"?"P":x.kind==="government"?"G":x.kind==="health"?"H":x.kind==="fire"?"F":x.kind==="construction"?"C":"•"}</span>`,iconSize:[28,28],iconAnchor:[14,14]});
      const marker=L.marker([x.lat,x.lon],{icon});
      const safeName=String(x.name).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
      marker.bindPopup(`<div class="acpt-popup"><b>${safeName}</b><span>${st.label}</span><small>${x.lat.toFixed(5)}, ${x.lon.toFixed(5)}</small><a href="${x.url}" target="_blank" rel="noopener">Сабти аслӣ дар OpenStreetMap ↗</a></div>`);
      group.addLayer(marker);
    });
    setItems(visible);setCount(visible.length);setError("");
  }
  useEffect(()=>{typeRef.current=type;if(mapRef.current)load(mapRef.current,type);},[type]);
  async function searchPlace(e){
    e.preventDefault();if(!query.trim())return;setError("");
    try{const res=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=tj&limit=1&q="+encodeURIComponent(query.trim()),{headers:{"Accept":"application/json"}});if(!res.ok)throw new Error();const rows=await res.json();if(!rows.length)throw new Error();const point=L.latLng(Number(rows[0].lat),Number(rows[0].lon));if(!TAJIKISTAN_BOUNDS.contains(point))throw new Error();mapRef.current.flyTo(point,13,{duration:1.1});}
    catch{setError("Ин ҷой дар маълумоти харита ёфт нашуд.");}
  }
  return <section className="acpt-map-shell">
    <div className="acpt-map-toolbar"><form onSubmit={searchPlace}><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Ҷустуҷӯи шаҳр, ноҳия ё маҳалла..."/><button type="submit">Ҷустуҷӯ</button></form><button className="map-locate" onClick={()=>mapRef.current?.flyTo([38.56,68.78],12,{duration:1.5})}>Душанбе</button><button className="map-locate" onClick={()=>mapRef.current?.flyTo([37.91,69.78],11,{duration:1.5})}>Кӯлоб</button><button className="map-locate" onClick={()=>mapRef.current?.flyTo([40.28,69.62],11,{duration:1.5})}>Хуҷанд</button></div>
    <div className="acpt-map-filters">{TYPES.map(t=><button key={t.id} className={type===t.id?"selected":""} onClick={()=>setType(t.id)}>{t.icon} {t.label}</button>)}</div>
    <div className="acpt-map-canvas"><div ref={host} className="acpt-leaflet-map"/>{loading&&<div className="map-loading"><span/>Маълумоти харита бор шуда истодааст...</div>}</div>
    <div className="map-legend">{Object.entries(STYLE).map(([key,value])=><span key={key}><i style={{background:value.color}}/>{value.label}</span>)}</div>
    <div className="acpt-map-status"><strong>{count.toLocaleString("tg-TJ")}</strong> объект дар қисми намоёни Тоҷикистон {zoom<9?"· Барои муассисаҳо наздик кунед":""}</div>
    {error&&<p className="map-error">{error}</p>}
    <p className="map-disclaimer">Манбаъ: OpenStreetMap, маълумоти ҷамъиятии ихтиёран воридшуда. Пӯшиши муассисаҳо метавонад нопурра ё кӯҳна бошад. Нуқтаҳо ҷойгиршавиро нишон медиҳанд, на далели хавф ё қонуншиканӣ.</p>
  </section>;
}
