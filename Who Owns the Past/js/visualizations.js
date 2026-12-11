/* Who Owns the Past? — v3 data chart + v4 artifact journeys.
   Reads the existing Digital Benin snapshot. No additional object totals inferred.
   Geographic paths illustrate documented location sequences, not undocumented travel itineraries. */
(() => {
  'use strict';
  const data = window.BENIN_INSTITUTIONS || [];
  const esc = v => String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const bar = document.getElementById('benin-top-institutions');
  const topFilter = document.getElementById('benin-top-country');
  if (bar && topFilter && data.length) {
    const countries = [...new Set(data.filter(x=>x.holding && Number.isFinite(x.holdingObjects)).map(x=>x.country))].sort();
    countries.forEach(c => { const o=document.createElement('option');o.value=c;o.textContent=c;topFilter.appendChild(o); });
    const renderBars = () => {
      const country=topFilter.value;
      const rows = data.filter(x=>x.holding && Number.isFinite(x.holdingObjects) && (country==='all'||x.country===country)).sort((a,b)=>b.holdingObjects-a.holdingObjects).slice(0,10);
      const max = Math.max(1,...rows.map(x=>x.holdingObjects));
      bar.innerHTML = rows.length ? rows.map((x,i)=>`<div class="benin-bar-row"><div class="benin-bar-meta"><span><b>${String(i+1).padStart(2,'0')}</b> ${esc(x.name)}</span><strong>${x.holdingObjects.toLocaleString('en-US')}</strong></div><div class="benin-bar-track"><div class="benin-bar-fill" style="width:${100*x.holdingObjects/max}%"></div></div><small>${esc(x.country)}</small></div>`).join('') : '<p>No holding records found for this selection.</p>';
    };
    topFilter.addEventListener('change',renderBars); renderBars();
  }

  // City-level historical stations; a city is not a verified museum entrance coordinate.
  const S = {
    benin: {name:'Benin City, Nigeria', lat:6.335, lng:5.623},
    london: {name:'London, United Kingdom',lat:51.5074,lng:-0.1278},
    lagos: {name:'Lagos, Nigeria',lat:6.5244,lng:3.3792},
    nyc: {name:'New York, United States',lat:40.7128,lng:-74.0060},
    cambridge: {name:'Cambridge, United Kingdom',lat:52.2053,lng:0.1218},
    berlin: {name:'Berlin, Germany',lat:52.52,lng:13.405}
  };
  const cases = {
    plaques: {title:'Warrior Chief & Junior Court Official', source:'https://www.metmuseum.org/press-releases/the-met-and-ncmm-mou-2021-news',
      events:[
        {year:'1897',place:'benin',title:'Removed from Benin City',text:'The plaques were taken during the 1897 British military occupation.'},
        {year:'1898–1950',place:'london',title:'British Museum',text:'Documented in the British Museum collection.'},
        {year:'1950–51',place:'lagos',title:'National Museum, Lagos',text:'Transferred to Nigeria through the British Museum.'},
        {year:'Unknown',place:null,title:'Unclear provenance',text:'The route back onto the international art market is not established. Any connection across this interval is illustrative, not a verified physical journey.'},
        {year:'1991',place:'nyc',title:'The Met, New York',text:'Entered The Met through a collector donation.'},
        {year:'2021',place:'nyc',title:'Restitution handover / announcement',text:'The Met and Nigerian representatives marked the transfer of the works. Do not infer a flight to Nigeria from the announcement.'}
      ]},
    okukor: {title:'Okukor - Benin Bronze Cockerel',source:'https://www.jesus.cam.ac.uk/articles/jesus-college-returns-benin-bronze-world-first',
      events:[
        {year:'1897',place:'benin',title:'Benin Royal Court',text:'The object was looted during the 1897 expedition.'},
        {year:'1905',place:'cambridge',title:'Jesus College, Cambridge',text:'Donated to the college by the father of a student.'},
        {year:'27 Oct 2021',place:'cambridge',title:'Handover to Nigerian delegates',text:'The college conducted the return ceremony in Cambridge. The ceremony is not a separate proven trip to Benin City.'}
      ]},
    head: {title:'Commemorative Head of a King',source:'https://www.smb.museum/en/whats-new/detail/first-restitution-of-benin-bronzes-from-the-ethnologisches-museum-commemorative-head-and-relief-plaque/',
      events:[
        {year:'Before 1897',place:'benin',title:'Royal Palace, Benin City',text:'Originally part of the Kingdom of Benin’s royal heritage.'},
        {year:'1897–98',place:null,title:'Uncertain possession',text:'Intermediate possession following the British conquest is not fully documented. Eduard Schmidt acquired it in the region between 1897 and 1898.'},
        {year:'1898',place:'berlin',title:'Berlin museum collection',text:'Sold to the then Royal Museum of Ethnology in Berlin.'},
        {year:'1 Jul 2022',place:'berlin',title:'Restitution handover',text:'Handover to Nigerian representatives, as documented by the Berlin museums. A separate journey to Nigeria is not inferred.'}
      ]}
  };
  const picker=document.getElementById('benin-artifact-picker');
  const journey=document.getElementById('benin-journey-events');
  const journeyLink=document.getElementById('benin-journey-source');
  const journeyMap=document.getElementById('benin-provenance-map');
  let routeMap=null, routeLayer=null;
  if (journeyMap && window.L) {
    routeMap=L.map(journeyMap,{zoomControl:true,minZoom:2,maxZoom:7,scrollWheelZoom:false}).setView([20,8],2);
    // No access to volunteered OSM tile servers: use an empty dark canvas if CARTO is unavailable.
    // For a base map, supply a compliant provider's approved tile URL/credential in your deployment.
    const key=(window.BENIN_CARTO_KEY||'').trim();
    if(key) L.tileLayer('https://basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png?key='+encodeURIComponent(key),{attribution:'&copy; OpenStreetMap contributors, &copy; CARTO',maxZoom:18}).addTo(routeMap);
    routeLayer=L.layerGroup().addTo(routeMap);
  }
  const draw = () => {
    if(!picker || !journey) return;
    const v=cases[picker.value]; if(!v) return;
    journey.innerHTML=v.events.map(e=>`<li class="benin-journey-item"><span>${esc(e.year)}</span><div><strong>${esc(e.title)}</strong><p>${esc(e.text)}</p>${e.place?`<small>${esc(S[e.place].name)}</small>`:'<small>Location undocumented</small>'}</div></li>`).join('');
    if(journeyLink) journeyLink.href=v.source;
    if(!routeMap) return;
    routeLayer.clearLayers();
    let prev=null, hasGap=false;
    const bounds=[];
    v.events.forEach((e,i)=>{
      if(!e.place){hasGap=true;return;}
      const s=S[e.place], ll=[s.lat,s.lng]; bounds.push(ll);
      if(prev && (prev[0]!==ll[0]||prev[1]!==ll[1])) {
        L.polyline([prev,ll],{color:hasGap?'#d4a56b':'#9bb4a2',weight:2.5,dashArray:hasGap?'5,9':null,opacity:0.85}).addTo(routeLayer);
      }
      L.circleMarker(ll,{radius:7,color:'#f6eee0',weight:1.5,fillColor:'#caa66e',fillOpacity:1}).bindTooltip(`${esc(e.year)}: ${esc(e.title)}<br>${esc(s.name)}`).addTo(routeLayer);
      prev=ll;hasGap=false;
    });
    if(bounds.length) routeMap.fitBounds(L.latLngBounds(bounds).pad(.5),{maxZoom:5,animate:false});
    setTimeout(()=>routeMap.invalidateSize(),50);
  };
  if(picker) {picker.addEventListener('change',draw);draw();}
  window.addEventListener('benin:journey-open', () => {
    if (!routeMap) return;
    requestAnimationFrame(() => {routeMap.invalidateSize(); draw();});
  });
  if (journey && routeMap) {
    journey.addEventListener('click', event => {
      const li = event.target.closest('.benin-journey-item');
      if (!li) return;
      const index = [...journey.children].indexOf(li);
      const ev = cases[picker?.value]?.events[index];
      const station = ev?.place ? S[ev.place] : null;
      journey.querySelectorAll('.benin-journey-item').forEach(item => item.classList.toggle('selected', item===li));
      if (station) routeMap.flyTo([station.lat,station.lng], Math.max(4,routeMap.getZoom()), {duration:0.6});
    });
  }
})();
