/* ==============================================================
   ATLAS MAROC 1.0 — OpenLayers + GeoServer
   Services : WMS (rendus SLD, TIME, GetFeatureInfo), WFS, WPS
   Interface locale servie par /geoserver/www/geoportail_maroc/
   Aucun identifiant ni secret ne doit être placé ici.
   =============================================================== */
(() => {
  "use strict";

  const ROOT = "/geoserver";
  const WMS = `${ROOT}/wms`;
  const WFS = `${ROOT}/maroc/ows`;
  const WPS = `${ROOT}/ows`;
  const YEARS = [2030, 2050, 2070, 2090];
  const CACHE_VERSION = "atlas-maroc-wps-v1";
  const $ = (id) => document.getElementById(id);

  if (!window.ol || !window.ol.Map) {
    $("serviceLabel").textContent = "OpenLayers non chargé (connexion Internet requise pour le CDN)";
    $("serviceLight").classList.add("error");
    return;
  }

  const layers = [
    // Erosion : styles de publication existants = style par défaut GeoServer.
    { id:"erosion_rusle", name:"Érosion · RUSLE", group:"Érosion des sols", subtitle:"Modèle RUSLE", method:"Estimation empirique de l'érosion potentielle par RUSLE. Interprétation dépendante de la construction des facteurs R, K, LS, C et P.", limits:"Le raster exprime une estimation modélisée, sensible aux facteurs d'entrée, à la résolution et aux unités de calcul.", bounds:[-18.321508,20.767022,-0.691508,35.977022], wps:true },
    { id:"erosion_rusle_arnoldus", name:"Érosion · RUSLE Arnoldus", group:"Érosion des sols", subtitle:"Variante de l'érosivité", method:"Variante RUSLE utilisant une estimation de l'érosivité pluviométrique associée à Arnoldus.", limits:"Les estimations peuvent diverger de RUSLE classique en raison de l'approche de l'érosivité.", bounds:[-18.321508,20.767022,-0.691508,35.977022], wps:true },
    { id:"erosion_gavrilovic", name:"Érosion · Gavrilović", group:"Érosion des sols", subtitle:"Potential Erosion Method", method:"Modélisation du potentiel d'érosion selon Gavrilović (EPM).", limits:"La définition, l'unité et l'échelle du résultat doivent être vérifiées avant de le comparer directement à RUSLE.", bounds:[-18.321508,20.767022,-0.691508,35.977022], wps:true },
    // AGB.
    { id:"agb_regression", name:"Biomasse · Régression", group:"Biomasse aérienne (AGB)", subtitle:"Approche empirique", method:"Estimation de la biomasse aérienne forestière par régression.", limits:"Les extrapolations hors des conditions d'apprentissage et les incertitudes des données de terrain doivent être discutées.", bounds:[-17.501428,20.499555,-0.498565,36.002231], wps:true },
    { id:"agb_random_forest", name:"Biomasse · Random Forest", group:"Biomasse aérienne (AGB)", subtitle:"Apprentissage automatique", method:"Estimation de la biomasse aérienne forestière par Random Forest.", limits:"La qualité du modèle dépend des observations d'entraînement, de leur répartition et des données spectrales.", bounds:[-17.501428,20.499555,-0.498565,36.002231], wps:true },
    // Séries climatiques : les styles sont les styles SLD configurés dans GeoServer.
    { id:"tas_base", name:"Température · Référence", group:"Température (tas)", style:"style_tas", variable:"tas", scenario:"base", unit:"°C" },
    { id:"tas_ssp245", name:"Température · SSP2-4.5", group:"Température (tas)", style:"style_tas", variable:"tas", scenario:"ssp245", temporal:true, unit:"°C" },
    { id:"tas_ssp585", name:"Température · SSP5-8.5", group:"Température (tas)", style:"style_tas", variable:"tas", scenario:"ssp585", temporal:true, unit:"°C" },
    { id:"pr_base", name:"Précipitation · Référence", group:"Précipitations (pr)", style:"style_pr", variable:"pr", scenario:"base" },
    { id:"pr_ssp245", name:"Précipitation · SSP2-4.5", group:"Précipitations (pr)", style:"style_pr", variable:"pr", scenario:"ssp245", temporal:true },
    { id:"pr_ssp585", name:"Précipitation · SSP5-8.5", group:"Précipitations (pr)", style:"style_pr", variable:"pr", scenario:"ssp585", temporal:true },
    { id:"dtas_ssp245", name:"Réchauffement · SSP2-4.5", group:"Anomalie de température (dtas)", style:"style_dtas", variable:"dtas", scenario:"ssp245", temporal:true, unit:"°C" },
    { id:"dtas_ssp585", name:"Réchauffement · SSP5-8.5", group:"Anomalie de température (dtas)", style:"style_dtas", variable:"dtas", scenario:"ssp585", temporal:true, unit:"°C" },
    { id:"dpr_ssp245", name:"Variation précip. (%) · SSP2-4.5", group:"Anomalies de précipitations", style:"style_dpr", variable:"dpr", scenario:"ssp245", temporal:true, unit:"% (à vérifier dans les données)" },
    { id:"dpr_ssp585", name:"Variation précip. (%) · SSP5-8.5", group:"Anomalies de précipitations", style:"style_dpr", variable:"dpr", scenario:"ssp585", temporal:true, unit:"% (à vérifier dans les données)" },
    { id:"dprmm_ssp245", name:"Variation précip. (mm) · SSP2-4.5", group:"Anomalies de précipitations", style:"style_dprmm", variable:"dprmm", scenario:"ssp245", temporal:true, unit:"mm (à vérifier dans les données)" },
    { id:"dprmm_ssp585", name:"Variation précip. (mm) · SSP5-8.5", group:"Anomalies de précipitations", style:"style_dprmm", variable:"dprmm", scenario:"ssp585", temporal:true, unit:"mm (à vérifier dans les données)" },
    { id:"spi_mean_ssp245", name:"SPI moyen · SSP2-4.5", group:"Sécheresse (SPI)", style:"style_spi", variable:"spi_mean", scenario:"ssp245", temporal:true },
    { id:"spi_mean_ssp585", name:"SPI moyen · SSP5-8.5", group:"Sécheresse (SPI)", style:"style_spi", variable:"spi_mean", scenario:"ssp585", temporal:true },
    { id:"spi_dry_base", name:"Sécheresse SPI · Référence", group:"Sécheresse (SPI)", style:"style_spi_dry", variable:"spi_dry", scenario:"base" },
    { id:"spi_dry_ssp245", name:"Sécheresse SPI · SSP2-4.5", group:"Sécheresse (SPI)", style:"style_spi_dry", variable:"spi_dry", scenario:"ssp245", temporal:true },
    { id:"spi_dry_ssp585", name:"Sécheresse SPI · SSP5-8.5", group:"Sécheresse (SPI)", style:"style_spi_dry", variable:"spi_dry", scenario:"ssp585", temporal:true },
    { id:"spi_spread_ssp245", name:"Dispersion SPI · SSP2-4.5", group:"Sécheresse (SPI)", style:"style_spi_spread", variable:"spi_spread", scenario:"ssp245", temporal:true },
    { id:"spi_spread_ssp585", name:"Dispersion SPI · SSP5-8.5", group:"Sécheresse (SPI)", style:"style_spi_spread", variable:"spi_spread", scenario:"ssp585", temporal:true }
  ];
  const byId = new Map(layers.map(x => [x.id, x]));
  const groupOrder = [...new Set(layers.map(x => x.group))];
  const variableLabels = {
    tas:"Température moyenne (tas)", pr:"Précipitations (pr)", dtas:"Réchauffement (dtas)",
    dpr:"Variation relative des précipitations (dpr)", dprmm:"Variation absolue des précipitations (dprmm)",
    spi_mean:"SPI moyen", spi_dry:"Indicateur de sécheresse SPI", spi_spread:"Dispersion du SPI"
  };
  const rasterBounds = { erosion:[-18.321508,20.767022,-0.691508,35.977022], agb:[-17.501428,20.499555,-0.498565,36.002231] };
  const state = {
    active:new Map(), year:2050, mode:"identify", selectedRegion:null,
    rightId:"erosion_rusle_arnoldus", comparing:false, rightLayer:null,
    stats:[], statsLayer:null, statsRegion:"all", statsSource:"", thematic:false,
    regionCount:0, methods:new Map(), cachedReference:null, requestBusy:false,
    capabilitiesReady:false
  };

  function makeEl(tag, cls, text) { const e=document.createElement(tag); if(cls)e.className=cls; if(text!==undefined)e.textContent=text; return e; }
  function toast(msg) { const t=$("toast"); t.textContent=msg; t.classList.add("visible"); clearTimeout(toast.timer); toast.timer=setTimeout(()=>t.classList.remove("visible"),3200); }
  function setFooter(msg) { $("footerStatus").textContent=msg; }
  function formatValue(val,digits=3){return Number.isFinite(Number(val))?new Intl.NumberFormat("fr-FR",{maximumFractionDigits:digits}).format(Number(val)):"—";}
  function norm(s){return String(s||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();}
  function addOption(sel,val,label){const o=document.createElement("option");o.value=val;o.textContent=label;sel.appendChild(o);}
  function optionList(select,source){select.replaceChildren();source.forEach(x=>addOption(select,x.id,x.name));}
  function directChild(node,name){return Array.from(node.children||[]).find(x=>x.localName===name)||null;}
  function getTime(layer){
    if(!layer.temporal)return null;
    const iso=`${state.year}-01-01T00:00:00.000Z`;
    if (layer.availableTimes && layer.availableTimes.length){
      if (layer.availableTimes.includes(iso))return iso;
      const match=layer.availableTimes.find(t=>t.slice(0,4)===String(state.year));
      return match||iso; // Ne pas afficher silencieusement une autre année.
    }
    return iso; // seulement si la liste Capabilities ne fournit pas les dates.
  }
  function wmsParams(layer){
    const p={LAYERS:`maroc:${layer.id}`,FORMAT:"image/png",TRANSPARENT:true,TILED:true,VERSION:"1.1.1"};
    if(layer.style)p.STYLES=`maroc:${layer.style}`;
    const time=getTime(layer);
    if(time)p.TIME=time;
    return p;
  }
  function makeRasterLayer(layer){
    const source=new ol.source.TileWMS({url:WMS,params:wmsParams(layer),serverType:"geoserver",crossOrigin:"anonymous"});
    const l=new ol.layer.Tile({source,opacity:.86,visible:true}); l.set("layerId",layer.id);
    source.on("tileloaderror",()=>setFooter(`Une tuile n'a pas pu être chargée : ${layer.id}`));
    return l;
  }
  const view=new ol.View({center:ol.proj.fromLonLat([-7.6,29.8]),zoom:4.7,minZoom:2,maxZoom:16});
  const osmSource=new ol.source.OSM({crossOrigin:"anonymous"});
  const osmMain=new ol.layer.Tile({source:osmSource});
  const osmRight=new ol.layer.Tile({source:new ol.source.OSM({crossOrigin:"anonymous"})});
  const regionSource=new ol.source.Vector({
    url:`${WFS}?service=WFS&version=2.0.0&request=GetFeature&typeNames=maroc%3AMaroc_limite&outputFormat=application%2Fjson`,
    format:new ol.format.GeoJSON(),wrapX:false
  });
  function thematicColor(value){
    if(value<.5)return "rgba(184,226,169,.73)";
    if(value<1)return "rgba(133,205,130,.73)";
    if(value<2)return "rgba(244,218,108,.78)";
    if(value<3)return "rgba(241,152,72,.76)";
    return "rgba(207,79,69,.78)";
  }
  function getRow(feature){const key=norm(feature.get("shapeName")||feature.get("shapeNAME"));return state.stats.find(r=>norm(r.region)===key)||null;}
  const regionLayer=new ol.layer.Vector({source:regionSource,style:feature=>{
    const selected=feature===state.selectedRegion;
    const row=state.thematic?getRow(feature):null;
    return new ol.style.Style({
      stroke:new ol.style.Stroke({color:selected?"#efbd35":"#173b33",width:selected?3.5:1.8}),
      fill:new ol.style.Fill({color:row?thematicColor(row.moyenne):selected?"rgba(247,218,92,.17)":"rgba(255,255,255,.025)"})
    });
  }});
  const measureSource=new ol.source.Vector();
  const measureLayer=new ol.layer.Vector({source:measureSource,style:new ol.style.Style({
    fill:new ol.style.Fill({color:"rgba(9,119,93,.18)"}),
    stroke:new ol.style.Stroke({color:"#eb8b28",width:3}),
    image:new ol.style.Circle({radius:5,fill:new ol.style.Fill({color:"#fff"}),stroke:new ol.style.Stroke({color:"#eb8b28",width:2})})
  })});
  const mainMap=new ol.Map({target:"mapLeft",layers:[osmMain,regionLayer,measureLayer],view});
  mainMap.addControl(new ol.control.ScaleLine({units:"metric"}));
  const rightMap=new ol.Map({target:"mapRight",layers:[osmRight],view,controls:[]});
  function updateMainOrder(){
    const ls=mainMap.getLayers();
    state.active.forEach(l=>{if(ls.getArray().includes(l))ls.remove(l);});
    // l'ordre d'affichage suit l'ordre d'activation; régions et mesures restent au-dessus.
    const pos=ls.getArray().indexOf(regionLayer);
    let i=pos;
    state.active.forEach(l=>{ls.insertAt(i++,l);});
  }
  function fitMorocco(){
    const extent=ol.proj.transformExtent([-17.5,20.3,-.45,36.65],"EPSG:4326","EPSG:3857");
    view.fit(extent,{size:mainMap.getSize(),padding:[35,35,35,35],duration:350,maxZoom:6});
  }
  $("btnHome").addEventListener("click",fitMorocco);$("showMorocco").addEventListener("click",fitMorocco);
  $("basemapSelect").addEventListener("change",e=>{
    const visible=e.target.value==="osm";osmMain.setVisible(visible);osmRight.setVisible(visible);
    $("mapContainer").style.background=visible?"#e8f0ee":"#f3f5ef";
  });

  // ---------- CATALOGUE : 24 couches raster réelles ----------
  function updateSummary(){
    const n=state.active.size;$("activeCount").textContent=`${n} couche${n>1?"s":""} active${n>1?"s":""}`;
    $("mapTitle").textContent=n?Array.from(state.active.keys()).map(id=>byId.get(id).name).join(" · "):"Carte environnementale";
    $("leftMapLabel").textContent=n?`${n} couche${n>1?"s":""} · Maroc`:"Carte principale";
    $("mapSubtitle").textContent=`Horizon ${state.year} · EPSG:3857`;
  }
  function setLayerActive(id,visible){
    const layer=byId.get(id);if(!layer)return;
    if(visible&&!state.active.has(id)){const mapLayer=makeRasterLayer(layer);state.active.set(id,mapLayer);updateMainOrder();}
    if(!visible&&state.active.has(id)){mainMap.removeLayer(state.active.get(id));state.active.delete(id);}
    updateSummary();renderCatalogue();renderLegends();
  }
  function renderCatalogue(){
    const query=norm($("layerSearch").value);
    const root=$("layerCatalogue");root.replaceChildren();
    groupOrder.forEach(group=>{
      const matches=layers.filter(l=>l.group===group&&(!query||norm(`${l.name} ${l.id} ${l.subtitle||""}`).includes(query)));
      if(!matches.length)return;
      const wrapper=makeEl("div","layer-group");
      const head=makeEl("div","group-head");head.append(makeEl("strong",null,group),makeEl("small",null,`${matches.length} couche${matches.length>1?"s":""}`));wrapper.appendChild(head);
      matches.forEach(layer=>{
        const entry=makeEl("div","layer-entry");const line=makeEl("div","layer-heading");
        const cb=document.createElement("input");cb.type="checkbox";cb.checked=state.active.has(layer.id);cb.id=`layer-check-${layer.id}`;
        cb.addEventListener("change",()=>setLayerActive(layer.id,cb.checked));
        const label=document.createElement("label");label.htmlFor=cb.id;label.textContent=layer.name;
        const info=makeEl("button","layer-info","i");info.type="button";info.title="Afficher les métadonnées";
        info.addEventListener("click",()=>{$("metadataLayer").value=layer.id;renderMetadata();activatePanel("info");});
        line.append(cb,label,info);entry.appendChild(line);
        const sub=makeEl("div","layer-sub",`${layer.id}${layer.temporal?` · TIME ${state.year}`:""}`);entry.appendChild(sub);
        if(state.active.has(layer.id)){
          const op=makeEl("div","opacity-control");
          const lab=makeEl("span",null,"Opacité");const range=document.createElement("input");range.type="range";range.min="0";range.max="100";range.step="5";
          range.value=String(Math.round(state.active.get(layer.id).getOpacity()*100));
          const num=makeEl("span",null,`${range.value} %`);
          range.addEventListener("input",()=>{state.active.get(layer.id).setOpacity(Number(range.value)/100);num.textContent=`${range.value} %`;});
          op.append(lab,range,num);entry.appendChild(op);
        }
        wrapper.appendChild(entry);
      });root.appendChild(wrapper);
    });
    if(!root.children.length)root.appendChild(makeEl("p","muted","Aucune couche ne correspond à la recherche."));
  }
  $("layerSearch").addEventListener("input",renderCatalogue);
  $("clearLayers").addEventListener("click",()=>{Array.from(state.active.keys()).forEach(id=>setLayerActive(id,false));toast("Toutes les couches raster sont masquées.");});

  // ---------- LEGENDES OFFICIELLES GetLegendGraphic ----------
  function legendURL(layer){
    const url=new URL(WMS,window.location.origin);
    const p=new URLSearchParams({SERVICE:"WMS",VERSION:"1.1.1",REQUEST:"GetLegendGraphic",FORMAT:"image/png",WIDTH:"20",HEIGHT:"20",LAYER:`maroc:${layer.id}`,LEGEND_OPTIONS:"fontAntiAliasing:true"});
    if(layer.style)p.set("STYLE",`maroc:${layer.style}`);
    if(getTime(layer))p.set("TIME",getTime(layer));
    url.search=p.toString();return url.toString();
  }
  function renderLegends(){
    const root=$("legendContent");root.replaceChildren();
    if(state.thematic&&state.stats.length){
      const t=makeEl("div","legend-item");t.appendChild(makeEl("strong",null,"Moyenne RUSLE / zonale"));
      [["< 0,5","#b8e2a9"],["0,5 – 1","#85cd82"],["1 – 2","#f4da6c"],["2 – 3","#f19848"],["≥ 3","#cf4f45"]].forEach(([lab,color])=>{
        const r=makeEl("div");r.style.cssText="display:flex;align-items:center;gap:7px;margin:4px 0;font-size:10px";
        const sw=makeEl("span");sw.style.cssText=`display:inline-block;width:17px;height:10px;background:${color}`;
        r.append(sw,makeEl("span",null,lab));t.appendChild(r);
      });root.appendChild(t);
    }
    state.active.forEach((_,id)=>{
      const layer=byId.get(id);const item=makeEl("div","legend-item");item.appendChild(makeEl("strong",null,layer.name));
      const img=document.createElement("img");img.loading="lazy";img.alt=`Légende GeoServer pour ${layer.name}`;img.src=legendURL(layer);
      img.addEventListener("error",()=>{img.replaceWith(makeEl("p",null,"Légende non disponible — vérifier le style SLD."));});
      item.appendChild(img);root.appendChild(item);
    });
    if(!root.children.length)root.appendChild(makeEl("p","muted","Activez une couche pour afficher sa légende."));
  }
  $("legendToggle").addEventListener("click",()=>{
    const hidden=$("legendContent").hidden;$("legendContent").hidden=!hidden;$("legendToggle").textContent=hidden?"−":"+";
  });

  // ---------- CLIMAT : scénario, horizon, TIME ----------
  const climateVariables=["tas","pr","dtas","dpr","dprmm","spi_mean","spi_dry","spi_spread"];
  climateVariables.forEach(key=>addOption($("climateVariable"),key,variableLabels[key]));
  function refreshScenarios(){
    const variable=$("climateVariable").value;const choices=layers.filter(l=>l.variable===variable);
    $("climateScenario").replaceChildren();
    const labels={base:"Référence 1985–2014",ssp245:"SSP2-4.5",ssp585:"SSP5-8.5"};
    ["base","ssp245","ssp585"].filter(k=>choices.some(l=>l.scenario===k)).forEach(k=>addOption($("climateScenario"),k,labels[k]));
    if(choices.some(x=>x.scenario==="ssp245"))$("climateScenario").value="ssp245";
    refreshTimeInfo();
  }
  function chosenClimate(){return layers.find(l=>l.variable===$("climateVariable").value&&l.scenario===$("climateScenario").value)||null;}
  function refreshTimeInfo(){
    const layer=chosenClimate();if(!layer)return;
    $("climateYear").disabled=!layer.temporal;
    $("timeInfo").textContent=!layer.temporal?"Couche de référence : pas de dimension TIME.":layer.availableTimes?.length?`Années publiées par WMS : ${[...new Set(layer.availableTimes.map(t=>t.slice(0,4)))].join(", ")}.`:`Dates prévues : 2030, 2050, 2070, 2090. Vérification WMS en cours ou non disponible.`;
  }
  $("climateVariable").addEventListener("change",refreshScenarios);
  $("climateScenario").addEventListener("change",refreshTimeInfo);
  $("climateYear").addEventListener("change",e=>setYear(Number(e.target.value)));
  function setYear(year){
    state.year=year;$("climateYear").value=String(year);
    state.active.forEach((sourceLayer,id)=>{const conf=byId.get(id);if(conf.temporal)sourceLayer.getSource().updateParams(wmsParams(conf));});
    if(state.rightLayer){const conf=byId.get(state.rightId);state.rightLayer.getSource().updateParams(wmsParams(conf));}
    renderCatalogue();renderLegends();updateSummary();refreshTimeInfo();
  }
  $("applyClimate").addEventListener("click",()=>{
    const l=chosenClimate();if(!l)return;
    if(l.temporal&&l.availableTimes?.length&&!l.availableTimes.some(t=>t.slice(0,4)===String(state.year)))return toast(`Horizon ${state.year} absent de la dimension TIME de cette couche.`);
    setLayerActive(l.id,true);toast(`${l.name}${l.temporal?` · ${state.year}`:""} affichée.`);
  });
  $("stepClimate").addEventListener("click",()=>{
    const i=YEARS.indexOf(state.year);setYear(YEARS[(i+1)%YEARS.length]);
    const l=chosenClimate();if(l?.temporal){if(!state.active.has(l.id))setLayerActive(l.id,true);}
  });
  async function readCapabilities(){
    const url=new URL(WMS,location.origin);url.search=new URLSearchParams({SERVICE:"WMS",VERSION:"1.3.0",REQUEST:"GetCapabilities"}).toString();
    try{
      const res=await fetch(url.toString(),{credentials:"same-origin"});if(!res.ok)throw new Error(String(res.status));
      const doc=new DOMParser().parseFromString(await res.text(),"application/xml");
      const advertised=new Map();
      Array.from(doc.getElementsByTagNameNS("*","Layer")).forEach(item=>{
        const name=directChild(item,"Name")?.textContent?.trim();if(name)advertised.set(name,item);
      });
      layers.forEach(layer=>{
        const node=advertised.get(`maroc:${layer.id}`);if(!node){layer.published=false;return;}
        layer.published=true;
        const metadataNode = Array.from(node.children).find(x => x.localName === "MetadataURL" && (x.getAttribute("type") || "").toUpperCase().includes("ISO"));
        const online = metadataNode && Array.from(metadataNode.getElementsByTagNameNS("*", "OnlineResource"))[0];
        const resourceUrl = online && online.getAttributeNS("http://www.w3.org/1999/xlink", "href");
        if (resourceUrl) metadataLinks.set(layer.id, resourceUrl);
        const dimension=Array.from(node.children).find(x=>(x.localName==="Dimension"||x.localName==="Extent")&&x.getAttribute("name")?.toLowerCase()==="time");
        if(dimension){const data=dimension.textContent.trim();if(data.includes(",")&&!data.includes("/")){layer.availableTimes=data.split(",").map(x=>x.trim());}else if(data&&!data.includes("/"))layer.availableTimes=[data];}
      });
             const regionNode = advertised.get("maroc:Maroc_limite");
       if (regionNode) {
         const metadataNode = Array.from(regionNode.children).find(x => x.localName === "MetadataURL" && (x.getAttribute("type") || "").toUpperCase().includes("ISO"));
         const online = metadataNode && Array.from(metadataNode.getElementsByTagNameNS("*", "OnlineResource"))[0];
         const resourceUrl = online && online.getAttributeNS("http://www.w3.org/1999/xlink", "href");
         if (resourceUrl) metadataLinks.set("Maroc_limite", resourceUrl);
       }
       state.capabilitiesReady=true;
      $("serviceLight").classList.add("ok");$("serviceLabel").textContent="GeoServer WMS accessible";
      refreshTimeInfo();setYear(state.year);renderMetadata();setFooter("WMS GetCapabilities vérifié");
    }catch(error){
      $("serviceLight").classList.add("error");$("serviceLabel").textContent="WMS GetCapabilities indisponible";
      setFooter("Vérifier GeoServer /geoserver/wms");console.warn("Capabilities WMS :",error);
    }
  }

  // ---------- COMPARAISON : deux cartes, vue synchronisée ----------
  optionList($("compareLayer"),layers);$("compareLayer").value=state.rightId;
  function refreshCompareLayer(){
    if(state.rightLayer)rightMap.removeLayer(state.rightLayer);
    state.rightId=$("compareLayer").value;state.rightLayer=makeRasterLayer(byId.get(state.rightId));
    state.rightLayer.setOpacity(Number($("compareOpacity").value)/100);
    rightMap.addLayer(state.rightLayer);$("rightMapLabel").textContent=byId.get(state.rightId).name;
  }
  $("compareLayer").addEventListener("change",refreshCompareLayer);
  $("compareOpacity").addEventListener("input",e=>{
    $("compareOpacityValue").textContent=`${e.target.value} %`;
    if(state.rightLayer)state.rightLayer.setOpacity(Number(e.target.value)/100);
  });
  function setComparison(active){
    state.comparing=active;$("rightPane").hidden=!active;$("toggleCompare").textContent=active?"Désactiver la comparaison":"Activer la comparaison";
    if(active&&!state.rightLayer)refreshCompareLayer();
    requestAnimationFrame(()=>{mainMap.updateSize();rightMap.updateSize();});
  }
  $("toggleCompare").addEventListener("click",()=>setComparison(!state.comparing));
  $("comparePreset").addEventListener("click",()=>{
    setLayerActive("erosion_rusle",true);$("compareLayer").value="erosion_rusle_arnoldus";refreshCompareLayer();setComparison(true);
    toast("RUSLE et RUSLE Arnoldus en cartes synchronisées.");
  });

  // ---------- SERVICES VECTORIELS, INTERROGATION, MESURES ----------
  function openDetails(title,items){
    const root=$("detailContent");root.replaceChildren();root.appendChild(makeEl("h3",null,title));
    Object.entries(items).forEach(([label,value])=>{
      const row=makeEl("div","detail-item");row.append(makeEl("strong",null,label),makeEl("span",null,String(value??"—")));root.appendChild(row);
    });$("detailSidebar").classList.add("open");requestAnimationFrame(()=>{mainMap.updateSize();rightMap.updateSize();});
  }
  $("detailClose").addEventListener("click",()=>{$("detailSidebar").classList.remove("open");requestAnimationFrame(()=>{mainMap.updateSize();rightMap.updateSize();});});
  regionSource.on("featuresloadend",()=>{state.regionCount=regionSource.getFeatures().length;setFooter(`${state.regionCount} régions WFS chargées`);});
  regionSource.on("featuresloaderror",()=>{setFooter("Erreur de chargement WFS");toast("La couche des régions n'a pas pu être chargée.");});
  async function queryRaster(map,coordinate,sourceLayer,conf){
    try{
      const src=sourceLayer.getSource();const url=src.getFeatureInfoUrl(coordinate,view.getResolution(),"EPSG:3857",{INFO_FORMAT:"application/json",FEATURE_COUNT:1});
      if(!url)return;
      const res=await fetch(url);if(!res.ok)throw new Error(`HTTP ${res.status}`);
      const json=await res.json();const properties=json.features?.[0]?.properties;
      if(!properties){toast(`Aucune donnée retournée par ${conf.name} à ce point.`);return;}
      const items={"Couche":conf.name};Object.entries(properties).slice(0,14).forEach(([k,v])=>{items[k]=typeof v==="object"?JSON.stringify(v):v;});
      const lonlat=ol.proj.toLonLat(coordinate);items["Coordonnées"]=`${lonlat[0].toFixed(5)}°, ${lonlat[1].toFixed(5)}°`;
      openDetails("Interrogation WMS GetFeatureInfo",items);
    }catch(e){toast(`GetFeatureInfo : ${e.message}`);}
  }
  async function onMapClick(event,map){
    if(state.mode!=="identify")return;
    if(map===mainMap){
      const feature=map.forEachFeatureAtPixel(event.pixel,(f,l)=>l===regionLayer?f:null);
      if(feature){state.selectedRegion=feature;regionLayer.changed();
        const properties=feature.getProperties();const name=properties.shapeName||properties.shapeNAME||"Région";
        const display={"Nom":name,"ID régional":properties.ID??"non renseigné"};
        const row=getRow(feature);if(row){display["Érosion moyenne"]=`${formatValue(row.moyenne,4)}`;display["Maximum"]=`${formatValue(row.maximum,2)}`;}
        openDetails("Région sélectionnée",display);toast(name);return;
      }
    }
    const collection=map===mainMap?Array.from(state.active.entries()).reverse().map(([id,l])=>[byId.get(id),l]):state.rightLayer?[[byId.get(state.rightId),state.rightLayer]]:[];
    if(collection.length)await queryRaster(map,event.coordinate,collection[0][1],collection[0][0]);
  }
  mainMap.on("singleclick",e=>onMapClick(e,mainMap));rightMap.on("singleclick",e=>onMapClick(e,rightMap));
  mainMap.on("pointermove",e=>{
    if(e.dragging)return;
    const [lon,lat]=ol.proj.toLonLat(e.coordinate);$("mouseCoords").textContent=`Lon ${lon.toFixed(4)}° · Lat ${lat.toFixed(4)}°`;
  });
  let draw=null;
  function setMode(mode){
    state.mode=mode;
    if(draw){mainMap.removeInteraction(draw);draw=null;}
    ["btnIdentify","btnDistance","btnArea"].forEach(id=>$(id).classList.remove("active"));
    const activeId=mode==="identify"?"btnIdentify":mode==="distance"?"btnDistance":"btnArea";$(activeId).classList.add("active");
    if(mode==="distance"||mode==="area"){
      draw=new ol.interaction.Draw({source:measureSource,type:mode==="distance"?"LineString":"Polygon"});
      mainMap.addInteraction(draw);
      draw.on("drawend",event=>{
        const geom=event.feature.getGeometry();
        if(mode==="distance"){
          const len=ol.sphere.getLength(geom);openDetails("Mesure de distance",{"Distance":len>=1000?`${formatValue(len/1000,2)} km`:`${formatValue(len,1)} m`,"Méthode":"Distance géodésique OpenLayers"});
        }else{
          const area=ol.sphere.getArea(geom);openDetails("Mesure de superficie",{"Superficie":area>=1e6?`${formatValue(area/1e6,2)} km²`:`${formatValue(area,0)} m²`,"Méthode":"Superficie géodésique OpenLayers"});
        }
      });toast(mode==="distance"?"Cliquez pour tracer une distance ; double-clic pour terminer.":"Dessinez un polygone ; double-clic pour terminer.");
    }
  }
  $("btnIdentify").addEventListener("click",()=>setMode("identify"));
  $("btnDistance").addEventListener("click",()=>setMode("distance"));
  $("btnArea").addEventListener("click",()=>setMode("area"));
  $("btnClearMeasures").addEventListener("click",()=>{measureSource.clear();setMode("identify");});

  // ---------- WPS : calcul côté GeoServer, résultats côté navigateur ----------
  const wpsLayers=layers.filter(l=>l.wps);optionList($("wpsLayer"),wpsLayers);
  const RUSLE_REFERENCE="data/rusle_stats_reference.json";
  function cacheKey(layer,region){return `${CACHE_VERSION}:${layer}:${region}`;}
  function getRegionKey(){if($("wpsRegion").value!=="selected")return "all";
    if(!state.selectedRegion)throw new Error("Sélectionnez d'abord une région sur la carte.");
    const id=state.selectedRegion.get("ID");if(id===undefined||id===null||!/^\d+$/.test(String(id)))throw new Error("Identifiant ID numérique manquant dans la région.");
    return `ID-${id}`;
  }
  function getStored(layer,region){
    try{const data=JSON.parse(localStorage.getItem(cacheKey(layer,region))||"null");
      if(data&&Array.isArray(data.rows)&&data.rows.length===(region==="all"?12:1))return data;
    }catch(e){console.warn("Cache local illisible",e);}return null;
  }
  function storeRows(layer,region,rows){try{localStorage.setItem(cacheKey(layer,region),JSON.stringify({date:new Date().toISOString(),rows,source:"WPS GeoServer"}));}catch(e){console.warn("Cache local saturé",e);}}
  function clipBounds(layer,region){
    const full=layer.bounds;
    if(!region)return full;
    const ex=ol.proj.transformExtent(region.getGeometry().getExtent(),"EPSG:3857","EPSG:4326");
    const margin=.02;
    const b=[Math.max(full[0],ex[0]-margin),Math.max(full[1],ex[1]-margin),Math.min(full[2],ex[2]+margin),Math.min(full[3],ex[3]+margin)];
    if(b[0]>=b[2]||b[1]>=b[3])throw new Error("La région ne recoupe pas l'emprise raster.");
    return b;
  }
  function makeWpsRequest(layer,regionKey){
    const one=regionKey!=="all"?state.selectedRegion:null;
    const bbox=clipBounds(layer,one);
    const filter=one?`<ogc:Filter><ogc:PropertyIsEqualTo><ogc:PropertyName>ID</ogc:PropertyName><ogc:Literal>${String(one.get("ID"))}</ogc:Literal></ogc:PropertyIsEqualTo></ogc:Filter>`:"";
    // Important : NE PAS ajouter un wps:Input classification avec Body vide.
    return `<?xml version="1.0" encoding="UTF-8"?>
<wps:Execute service="WPS" version="1.0.0" xmlns:wps="http://www.opengis.net/wps/1.0.0" xmlns:ows="http://www.opengis.net/ows/1.1" xmlns:wcs="http://www.opengis.net/wcs/1.1.1" xmlns:wfs="http://www.opengis.net/wfs" xmlns:ogc="http://www.opengis.net/ogc" xmlns:xlink="http://www.w3.org/1999/xlink">
 <ows:Identifier>ras:RasterZonalStatistics</ows:Identifier>
 <wps:DataInputs>
  <wps:Input><ows:Identifier>data</ows:Identifier>
   <wps:Reference mimeType="image/tiff" xlink:href="http://geoserver/wcs" method="POST"><wps:Body>
    <wcs:GetCoverage service="WCS" version="1.1.1"><ows:Identifier>maroc:${layer.id}</ows:Identifier>
     <wcs:DomainSubset><ows:BoundingBox crs="http://www.opengis.net/gml/srs/epsg.xml#4326"><ows:LowerCorner>${bbox[0]} ${bbox[1]}</ows:LowerCorner><ows:UpperCorner>${bbox[2]} ${bbox[3]}</ows:UpperCorner></ows:BoundingBox></wcs:DomainSubset>
     <wcs:Output format="image/tiff"/>
    </wcs:GetCoverage>
   </wps:Body></wps:Reference>
  </wps:Input>
  <wps:Input><ows:Identifier>band</ows:Identifier><wps:Data><wps:LiteralData>0</wps:LiteralData></wps:Data></wps:Input>
  <wps:Input><ows:Identifier>zones</ows:Identifier><wps:Reference mimeType="text/xml" xlink:href="http://geoserver/wfs" method="POST"><wps:Body>
   <wfs:GetFeature service="WFS" version="1.0.0" outputFormat="GML2" xmlns:maroc="http://maroc.local"><wfs:Query typeName="maroc:Maroc_limite">${filter}</wfs:Query></wfs:GetFeature>
  </wps:Body></wps:Reference></wps:Input>
 </wps:DataInputs>
 <wps:ResponseForm><wps:RawDataOutput mimeType="text/xml; subtype=wfs-collection/1.0"><ows:Identifier>statistics</ows:Identifier></wps:RawDataOutput></wps:ResponseForm>
</wps:Execute>`;
  }
  function parseWps(text,expected){
    const doc=new DOMParser().parseFromString(text,"application/xml");
    if(doc.getElementsByTagName("parsererror").length)throw new Error("Réponse XML invalide.");
    const ex=doc.getElementsByTagNameNS("*","ExceptionText");if(ex.length)throw new Error(ex[0].textContent.trim());
    const members=Array.from(doc.getElementsByTagNameNS("*","featureMember"));
    if(members.length!==expected)throw new Error(`Résultat incomplet : ${members.length} zone(s) reçue(s), ${expected} attendue(s).`);
    const rows=members.map(member=>{
      const feature=member.firstElementChild;if(!feature)throw new Error("Entité WPS vide.");
      const field=name=>directChild(feature,name)?.textContent?.trim()??"";
      const val=name=>{const raw=field(name);if(!raw)throw new Error(`Champ manquant : ${name}`);const n=Number(raw);if(!Number.isFinite(n))throw new Error(`Champ ${name} non numérique`);return n;};
      return {region:field("z_shapeName")||"Région",moyenne:val("avg"),maximum:val("max"),minimum:val("min"),ecart:val("stddev"),pixels:val("count"),id:field("z_ID")};
    });
    rows.sort((a,b)=>b.moyenne-a.moyenne);return rows;
  }
  function showResults(rows,layerId,regionKey,source){
    state.stats=rows;state.statsLayer=layerId;state.statsRegion=regionKey;state.statsSource=source;
    state.thematic=layerId==="erosion_rusle"&&regionKey==="all";
    regionLayer.changed();renderLegends();
    const root=$("wpsResults");root.replaceChildren();
    root.appendChild(makeEl("h3",null,`Résultats · ${byId.get(layerId).name}`));
    root.appendChild(makeEl("p","results-source",source));
    const table=makeEl("table","result-table");const thead=makeEl("thead"),head=makeEl("tr");
    ["Région","Moyenne","Maximum"].forEach(s=>head.appendChild(makeEl("th",null,s)));thead.appendChild(head);table.appendChild(thead);
    const tbody=makeEl("tbody");
    rows.forEach(r=>{const tr=makeEl("tr");tr.append(makeEl("td",null,r.region),makeEl("td",null,formatValue(r.moyenne,3)),makeEl("td",null,formatValue(r.maximum,2)));tbody.appendChild(tr);});
    table.appendChild(tbody);root.appendChild(table);
    const bars=makeEl("div","mini-bars");const max=Math.max(...rows.map(r=>r.moyenne),.00001);
    rows.slice(0,8).forEach(r=>{
      const line=makeEl("div","mini-bar-row"),name=makeEl("span",null,r.region),track=makeEl("div","mini-track"),fill=makeEl("div","mini-fill");
      fill.style.width=`${Math.min(100,100*r.moyenne/max)}%`;track.appendChild(fill);line.append(name,track,makeEl("span",null,formatValue(r.moyenne,2)));bars.appendChild(line);
    });root.appendChild(bars);$("wpsExport").disabled=false;
    $("wpsStatus").textContent=`${rows.length} région${rows.length>1?"s":""} · ${source}`;
  }
  async function showCached(){
    try{
      const id=$("wpsLayer").value;const key=getRegionKey();const stored=getStored(id,key);
      if(stored){showResults(stored.rows,id,key,`Calcul WPS enregistré le ${new Date(stored.date).toLocaleString("fr-FR")} · cache navigateur`);return;}
      if(id==="erosion_rusle"&&key==="all"){
        const res=await fetch(RUSLE_REFERENCE,{cache:"no-store"});if(!res.ok)throw new Error("Référence RUSLE introuvable.");
        const reference=await res.json();if(reference.rows?.length!==12)throw new Error("Référence RUSLE incomplète.");
        showResults(reference.rows,id,key,"Résultats WPS antérieurs validés (non recalculés à ce clic)");return;
      }
      $("wpsStatus").textContent="Aucun résultat enregistré pour ce raster et cette zone. Utilisez « Lancer le vrai WPS ».";
    }catch(e){$("wpsStatus").textContent=e.message;}
  }
  $("wpsCached").addEventListener("click",showCached);
  async function runWps(){
    if(state.requestBusy)return;
    const button=$("wpsRun");state.requestBusy=true;button.disabled=true;$("wpsCached").disabled=true;
    try{
      const id=$("wpsLayer").value,conf=byId.get(id),key=getRegionKey();
      $("wpsStatus").textContent=`Calcul réel ${conf.name} en cours sur GeoServer (ce calcul peut être long)…`;
      const req=makeWpsRequest(conf,key);
      const response=await fetch(WPS,{method:"POST",headers:{"Content-Type":"application/xml"},body:req,credentials:"same-origin"});
      const text=await response.text();
      if(!response.ok)throw new Error(`HTTP ${response.status} · ${text.slice(0,180)}`);
      const rows=parseWps(text,key==="all"?12:1);
      storeRows(id,key,rows);
      showResults(rows,id,key,`WPS GeoServer exécuté le ${new Date().toLocaleString("fr-FR")}`);
      toast(`${rows.length} région(s) calculée(s) sur GeoServer.`);
    }catch(error){$("wpsStatus").textContent=`Échec WPS : ${error.message}`;console.error("WPS GeoServer",error);}
    finally{state.requestBusy=false;button.disabled=false;$("wpsCached").disabled=false;}
  }
  $("wpsRun").addEventListener("click",runWps);
  $("wpsClearCache").addEventListener("click",()=>{
    const id=$("wpsLayer").value;try{localStorage.removeItem(cacheKey(id,getRegionKey()));toast("Cache local de cette analyse supprimé.");}catch(e){toast(e.message);}
  });
  $("wpsExport").addEventListener("click",()=>{
    if(!state.stats.length)return;
    const separator=";";
    const quote=x=>`"${String(x??"").replace(/"/g,'""')}"`;
    const lines=[["Région","Moyenne","Minimum","Maximum","Écart-type","Pixels"].join(separator),...state.stats.map(r=>[r.region,r.moyenne,r.minimum??"",r.maximum,r.ecart??"",r.pixels??""].map(quote).join(separator))];
    const content="\ufeff"+lines.join("\r\n");const blob=new Blob([content],{type:"text/csv;charset=utf-8"});
    const link=document.createElement("a");link.href=URL.createObjectURL(blob);link.download=`wps_${state.statsLayer}_${state.statsRegion}.csv`;link.click();setTimeout(()=>URL.revokeObjectURL(link.href),3000);
  });

  // ---------- MÉTADONNÉES SCIENTIFIQUES ET FICHES ISO 19139 ----------
  // Les couches, styles WMS, TIME et traitements WPS ne sont pas modifiés.
  const isoCatalog = {
    "erosion_rusle": {
        "title": "Érosion hydrique des sols au Maroc — RUSLE",
        "abstract": "Estimation de la perte annuelle potentielle de sol par RUSLE (A=R×K×LS×C×P) sur le territoire marocain. R : indice de Fournier modifié et relation Renard–Freimund ; K : formule EPIC de Williams ; LS : pente issue du Copernicus DEM GLO-90 ; C : classes WorldCover ; P fixé à 1. Unité : t/ha/an. Résultat indicatif, non issu de mesures de terrain.",
        "unit": "t·ha⁻¹·an⁻¹",
        "limits": "Indicateur modélisé et non mesuré ; aucune validation de terrain. R issu de pluies mensuelles, LS avec longueur de pente 50 m, facteur P=1, résolutions sources hétérogènes ; l’érosion éolienne et l’érosion en ravines ne sont pas prises en compte. Raster GeoServer reprojeté en EPSG:4326 ; méthode et paramètres de reprojection finale non documentés.",
        "file": "erosion_rusle_iso19139.xml",
        "sources": "WorldClim 2.1, SoilGrids 2.0, Copernicus DEM GLO-90, ESA WorldCover 2021",
        "resolution": "Grille de calcul : 100 m (EPSG:32629) ; diffusion : EPSG:4326"
    },
    "erosion_rusle_arnoldus": {
        "title": "Érosion hydrique au Maroc — RUSLE avec R d’Arnoldus",
        "abstract": "Variante de RUSLE utilisant pour R l’approximation d’Arnoldus (R≈0,264×MFI^1,5), avec facteurs K, LS, C et P identiques à la carte RUSLE classique. Estimation indicative des pertes de sol en t/ha/an. Il ne s’agit pas d’une exécution de MUSLE.",
        "unit": "t·ha⁻¹·an⁻¹",
        "limits": "Indicateur modélisé et non mesuré ; aucune validation de terrain. R issu de pluies mensuelles, LS avec longueur de pente 50 m, facteur P=1, résolutions sources hétérogènes ; l’érosion éolienne et l’érosion en ravines ne sont pas prises en compte. Raster GeoServer reprojeté en EPSG:4326 ; méthode et paramètres de reprojection finale non documentés. Variante de sensibilité de RUSLE ; ce n’est pas MUSLE.",
        "file": "erosion_rusle_arnoldus_iso19139.xml",
        "sources": "WorldClim 2.1, SoilGrids 2.0, Copernicus DEM GLO-90, ESA WorldCover 2021",
        "resolution": "Grille de calcul : 100 m (EPSG:32629) ; diffusion : EPSG:4326"
    },
    "erosion_gavrilovic": {
        "title": "Potentiel d’érosion et de production de sédiments au Maroc — Gavrilović",
        "abstract": "Carte du potentiel de production brute annuelle de sédiments selon la méthode empirique EPM de Gavrilović. Combinaison de la température moyenne, des précipitations annuelles, de la pente et des coefficients X, Y et φ approchés en l’absence de lithologie. Unité : m³/km²/an. Ce résultat ne mesure pas le transport effectif en aval.",
        "unit": "m³·km⁻²·an⁻¹",
        "limits": "X, Y et φ approximés faute de données lithologiques ; coefficient de rétention Ru non calculé. Modèle destiné initialement aux bassins versants, appliqué ici à des pixels. Aucune validation terrain. Ne pas comparer directement aux unités RUSLE.",
        "file": "erosion_gavrilovic_iso19139.xml",
        "sources": "WorldClim 2.1, SoilGrids 2.0, Copernicus DEM GLO-90, ESA WorldCover 2021",
        "resolution": "Grille de calcul : 100 m (EPSG:32629) ; diffusion : EPSG:4326"
    },
    "agb_regression": {
        "title": "Biomasse aérienne forestière du Nord du Maroc — Régression multiple",
        "abstract": "Estimation de biomasse aérienne forestière (AGB) en Mg/ha par régression linéaire multiple à quatre variables : NDVI au printemps 2022, NDVI en été 2022, couvert arboré Hansen et pluie annuelle CHIRPS. Référence d’apprentissage GEDI L4A, masque forestier ESA WorldCover. Export annoncé à 250 m sur le Nord du Maroc.",
        "unit": "Mg/ha",
        "limits": "Estimations apprises sur GEDI L4A (référence indirecte, non inventaire terrain), sans validation terrain indépendante. Entraînement sur cinq zones du Nord ; extrapolation hors échantillon incertaine. Décalages temporels des sources, autocorrélation spatiale, résolution d’export 250 m. Notes de méthode : export original limité au Nord [-10,31,-1,36] ; l’emprise de publication GeoServer plus large doit être vérifiée contre le fichier effectivement publié. Le R² de cette régression à quatre variables n’est pas rapporté séparément.",
        "file": "agb_regression_iso19139.xml",
        "sources": "GEDI L4A, Sentinel-2, CHIRPS, Hansen Global Forest Change et ESA WorldCover",
        "resolution": "Production : 250 m (Nord du Maroc) ; diffusion : EPSG:4326"
    },
    "agb_random_forest": {
        "title": "Biomasse aérienne forestière du Nord du Maroc — Random Forest",
        "abstract": "Estimation de biomasse aérienne forestière (AGB) en Mg/ha par Random Forest régressif sur 22 variables optiques, radar, topographiques, climatiques et forestières. Référence GEDI L4A et masque ESA WorldCover. Évaluation spatiale GroupKFold 5 plis par blocs d’environ 10 km ; R²=0,242 pour le modèle sans variables régionales, selon les notes.",
        "unit": "Mg/ha",
        "limits": "Estimations apprises sur GEDI L4A (référence indirecte, non inventaire terrain), sans validation terrain indépendante. Entraînement sur cinq zones du Nord ; extrapolation hors échantillon incertaine. Décalages temporels des sources, autocorrélation spatiale, résolution d’export 250 m. Notes de méthode : export original limité au Nord [-10,31,-1,36] ; l’emprise de publication GeoServer plus large doit être vérifiée contre le fichier effectivement publié. Performance spatiale limitée, RMSE de l’ordre de 41 Mg/ha ; résultats indicatifs. Comparaison GEDI L4B non indépendante du GEDI L4A utilisé à l’entraînement.",
        "file": "agb_random_forest_iso19139.xml",
        "sources": "GEDI L4A, Sentinel-1/2, SRTM, CHIRPS, WorldClim, Hansen et ESA WorldCover",
        "resolution": "Production : 250 m (Nord du Maroc) ; diffusion : EPSG:4326"
    },
    "tas_base": {
        "title": "Température moyenne annuelle — Maroc — référence historique 1985–2014",
        "abstract": "Couche raster climatique du Maroc, variable tas, scénario référence historique 1985–2014. Moyenne temporelle des températures journalières, moyenne d’ensemble sur quatre modèles, conversion K→°C. Unité : °C. Période de référence historique : 1985-2014 ; couche statique sans dimension TIME. Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "°C",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques.",
        "file": "tas_base_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "tas_ssp245": {
        "title": "Température moyenne annuelle — Maroc — SSP2-4.5",
        "abstract": "Couche raster climatique du Maroc, variable tas, scénario SSP2-4.5. Moyenne temporelle des températures journalières, moyenne d’ensemble sur quatre modèles, conversion K→°C. Unité : °C. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "°C",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques.",
        "file": "tas_ssp245_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "tas_ssp585": {
        "title": "Température moyenne annuelle — Maroc — SSP5-8.5",
        "abstract": "Couche raster climatique du Maroc, variable tas, scénario SSP5-8.5. Moyenne temporelle des températures journalières, moyenne d’ensemble sur quatre modèles, conversion K→°C. Unité : °C. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "°C",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques.",
        "file": "tas_ssp585_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "pr_base": {
        "title": "Précipitations annuelles — Maroc — référence historique 1985–2014",
        "abstract": "Couche raster climatique du Maroc, variable pr, scénario référence historique 1985–2014. Moyenne du flux quotidien de précipitation des quatre modèles convertie en cumul annuel approximatif (×86400×365). Unité : mm/an. Période de référence historique : 1985-2014 ; couche statique sans dimension TIME. Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "mm/an",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques. Conversion du flux pr en mm/an utilisant 365 jours par an.",
        "file": "pr_base_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "pr_ssp245": {
        "title": "Précipitations annuelles — Maroc — SSP2-4.5",
        "abstract": "Couche raster climatique du Maroc, variable pr, scénario SSP2-4.5. Moyenne du flux quotidien de précipitation des quatre modèles convertie en cumul annuel approximatif (×86400×365). Unité : mm/an. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "mm/an",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques. Conversion du flux pr en mm/an utilisant 365 jours par an.",
        "file": "pr_ssp245_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "pr_ssp585": {
        "title": "Précipitations annuelles — Maroc — SSP5-8.5",
        "abstract": "Couche raster climatique du Maroc, variable pr, scénario SSP5-8.5. Moyenne du flux quotidien de précipitation des quatre modèles convertie en cumul annuel approximatif (×86400×365). Unité : mm/an. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "mm/an",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques. Conversion du flux pr en mm/an utilisant 365 jours par an.",
        "file": "pr_ssp585_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "dtas_ssp245": {
        "title": "Anomalie de température moyenne — Maroc — SSP2-4.5",
        "abstract": "Couche raster climatique du Maroc, variable dtas, scénario SSP2-4.5. Température future moins température historique 1985-2014 (°C). Unité : °C. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "°C",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques.",
        "file": "dtas_ssp245_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "dtas_ssp585": {
        "title": "Anomalie de température moyenne — Maroc — SSP5-8.5",
        "abstract": "Couche raster climatique du Maroc, variable dtas, scénario SSP5-8.5. Température future moins température historique 1985-2014 (°C). Unité : °C. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "°C",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques.",
        "file": "dtas_ssp585_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "dpr_ssp245": {
        "title": "Variation relative des précipitations — Maroc — SSP2-4.5",
        "abstract": "Couche raster climatique du Maroc, variable dpr, scénario SSP2-4.5. 100 × (pr_future − pr_base)/pr_base ; seulement lorsque pr_base ≥ 50 mm/an. Unité : %. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "%",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques. Le pourcentage est masqué si la précipitation historique est inférieure à 50 mm/an.",
        "file": "dpr_ssp245_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "dpr_ssp585": {
        "title": "Variation relative des précipitations — Maroc — SSP5-8.5",
        "abstract": "Couche raster climatique du Maroc, variable dpr, scénario SSP5-8.5. 100 × (pr_future − pr_base)/pr_base ; seulement lorsque pr_base ≥ 50 mm/an. Unité : %. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "%",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques. Le pourcentage est masqué si la précipitation historique est inférieure à 50 mm/an.",
        "file": "dpr_ssp585_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "dprmm_ssp245": {
        "title": "Variation absolue des précipitations — Maroc — SSP2-4.5",
        "abstract": "Couche raster climatique du Maroc, variable dprmm, scénario SSP2-4.5. pr_future − pr_base (mm/an). Unité : mm/an. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "mm/an",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques.",
        "file": "dprmm_ssp245_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "dprmm_ssp585": {
        "title": "Variation absolue des précipitations — Maroc — SSP5-8.5",
        "abstract": "Couche raster climatique du Maroc, variable dprmm, scénario SSP5-8.5. pr_future − pr_base (mm/an). Unité : mm/an. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "mm/an",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques.",
        "file": "dprmm_ssp585_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "spi_mean_ssp245": {
        "title": "SPI annuel moyen — Maroc — SSP2-4.5",
        "abstract": "Couche raster climatique du Maroc, variable spi_mean, scénario SSP2-4.5. SPI annuel calculé à partir des précipitations par modèle, puis moyenne des valeurs SPI sur la fenêtre de 20 ans et entre modèles. Unité : sans dimension. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "sans dimension",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques. SPI annuel calculé uniquement pour les cellules de pluie historique ≥ 50 mm/an ; ne tient pas compte de l’évapotranspiration ou des déficits saisonniers ; nombreuses cellules désertiques exclues.",
        "file": "spi_mean_ssp245_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "spi_mean_ssp585": {
        "title": "SPI annuel moyen — Maroc — SSP5-8.5",
        "abstract": "Couche raster climatique du Maroc, variable spi_mean, scénario SSP5-8.5. SPI annuel calculé à partir des précipitations par modèle, puis moyenne des valeurs SPI sur la fenêtre de 20 ans et entre modèles. Unité : sans dimension. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "sans dimension",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques. SPI annuel calculé uniquement pour les cellules de pluie historique ≥ 50 mm/an ; ne tient pas compte de l’évapotranspiration ou des déficits saisonniers ; nombreuses cellules désertiques exclues.",
        "file": "spi_mean_ssp585_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "spi_dry_base": {
        "title": "Fréquence des années sèches (SPI < -1) — Maroc — référence historique 1985–2014",
        "abstract": "Couche raster climatique du Maroc, variable spi_dry, scénario référence historique 1985–2014. 100 × proportion des années où SPI < −1 ; agrégation sur la période et entre modèles. Unité : % d’années avec SPI < -1. Période de référence historique : 1985-2014 ; couche statique sans dimension TIME. Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "% d’années avec SPI < -1",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques. SPI annuel calculé uniquement pour les cellules de pluie historique ≥ 50 mm/an ; ne tient pas compte de l’évapotranspiration ou des déficits saisonniers ; nombreuses cellules désertiques exclues.",
        "file": "spi_dry_base_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "spi_dry_ssp245": {
        "title": "Fréquence des années sèches (SPI < -1) — Maroc — SSP2-4.5",
        "abstract": "Couche raster climatique du Maroc, variable spi_dry, scénario SSP2-4.5. 100 × proportion des années où SPI < −1 ; agrégation sur la période et entre modèles. Unité : % d’années avec SPI < -1. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "% d’années avec SPI < -1",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques. SPI annuel calculé uniquement pour les cellules de pluie historique ≥ 50 mm/an ; ne tient pas compte de l’évapotranspiration ou des déficits saisonniers ; nombreuses cellules désertiques exclues.",
        "file": "spi_dry_ssp245_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "spi_dry_ssp585": {
        "title": "Fréquence des années sèches (SPI < -1) — Maroc — SSP5-8.5",
        "abstract": "Couche raster climatique du Maroc, variable spi_dry, scénario SSP5-8.5. 100 × proportion des années où SPI < −1 ; agrégation sur la période et entre modèles. Unité : % d’années avec SPI < -1. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "% d’années avec SPI < -1",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques. SPI annuel calculé uniquement pour les cellules de pluie historique ≥ 50 mm/an ; ne tient pas compte de l’évapotranspiration ou des déficits saisonniers ; nombreuses cellules désertiques exclues.",
        "file": "spi_dry_ssp585_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "spi_spread_ssp245": {
        "title": "Dispersion intermodèles de la fréquence d’années sèches — Maroc — SSP2-4.5",
        "abstract": "Couche raster climatique du Maroc, variable spi_spread, scénario SSP2-4.5. Écart-type entre modèles du pourcentage d’années sèches SPI < −1, exprimé en points de pourcentage. Unité : points de pourcentage. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "points de pourcentage",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques. SPI annuel calculé uniquement pour les cellules de pluie historique ≥ 50 mm/an ; ne tient pas compte de l’évapotranspiration ou des déficits saisonniers ; nombreuses cellules désertiques exclues.",
        "file": "spi_spread_ssp245_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "spi_spread_ssp585": {
        "title": "Dispersion intermodèles de la fréquence d’années sèches — Maroc — SSP5-8.5",
        "abstract": "Couche raster climatique du Maroc, variable spi_spread, scénario SSP5-8.5. Écart-type entre modèles du pourcentage d’années sèches SPI < −1, exprimé en points de pourcentage. Unité : points de pourcentage. Quatre horizons disponibles via TIME : 2030 (2021-2040), 2050 (2041-2060), 2070 (2061-2080), 2090 (2081-2100). Données dérivées du jeu NASA NEX-GDDP-CMIP6 (ensemble de quatre modèles) et préparées pour GeoServer.",
        "unit": "points de pourcentage",
        "limits": "Projections de modèles climatiques, non mesures futures ; résolution approximative de 25 km, moyenne de quatre modèles masquant leur dispersion. Les années 2030, 2050, 2070 et 2090 sont des étiquettes de fenêtres de 20 ans et non des années instantanées. Interpréter avec prudence les données sur les zones désertiques. SPI annuel calculé uniquement pour les cellules de pluie historique ≥ 50 mm/an ; ne tient pas compte de l’évapotranspiration ou des déficits saisonniers ; nombreuses cellules désertiques exclues.",
        "file": "spi_spread_ssp585_iso19139.xml",
        "sources": "NASA NEX-GDDP-CMIP6 ; 4 modèles CMIP6 : ACCESS-CM2, MPI-ESM1-2-HR, MRI-ESM2-0 et NorESM2-MM",
        "resolution": "Grille climatique : environ 0,25° (≈ 25 km) ; EPSG:4326"
    },
    "Maroc_limite": {
        "title": "Limites administratives des 12 régions du Maroc",
        "abstract": "Couche vectorielle de douze régions administratives utilisée pour l’affichage WFS, la sélection spatiale et les analyses zonales WPS. Cette ressource est distincte du masque national GADM (MAR + ESH) et de FAO GAUL utilisés dans les calculs raster. Origine précise, version et date des limites régionales à confirmer.",
        "unit": "sans objet",
        "limits": "Source, millésime et licence des limites régionales non identifiés ; ne pas supposer qu’il s’agit de GADM ou de FAO GAUL.",
        "file": "Maroc_limite_iso19139.xml",
        "sources": "Couche administrative publiée dans GeoServer",
        "resolution": "12 régions ; géométries MultiPolygon ; EPSG:4326"
    }
};
  const isoBase = `${ROOT}/www/geoportail_maroc/metadata/`;
  const metadataSelect = $("metadataLayer");
  optionList(metadataSelect, layers);
  addOption(metadataSelect, "Maroc_limite", "Limites administratives · 12 régions");

  // Si GeoServer annonce une URL ISO dans ses capacités WMS, on la préfère.
  const metadataLinks = new Map();
  function appendMetadataField(container, label, value) {
    if (value === null || value === undefined || value === "") return;
    const line = makeEl("div", "metadata-row");
    line.append(makeEl("b", null, label), makeEl("span", null, String(value)));
    container.appendChild(line);
  }
  function appendMetadataLink(container, label, url) {
    const a = makeEl("a", null, label);
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    container.appendChild(a);
    return a;
  }
  function renderMetadata() {
    const id = metadataSelect.value;
    const info = isoCatalog[id];
    const layer = byId.get(id);
    if (!info) return;
    const root = $("metadataContent");
    root.replaceChildren();

    const heading = makeEl("h3", null, info.title);
    root.appendChild(heading);
    appendMetadataField(root, "Identifiant GeoServer", `maroc:${id}`);
    appendMetadataField(root, "Catégorie", layer ? layer.group : "Limites administratives");
    appendMetadataField(root, "Résumé scientifique", info.abstract);
    appendMetadataField(root, "Sources et données", info.sources);
    appendMetadataField(root, "Résolution et référence spatiale", info.resolution);
    if (info.unit !== "sans objet") appendMetadataField(root, "Unité", info.unit);
    appendMetadataField(root, "Auteurs", "Abdelouadoud REHHALI · Ihssane HASSINI");
    appendMetadataField(root, "Affiliation", "IAV Hassan II · Sciences Géomatiques et Ingénierie Topographique · 2026–2027");

    if (layer) {
      appendMetadataField(root, "Style GeoServer", layer.style ? `maroc:${layer.style}` : "Style publié par défaut");
      if (layer.temporal) {
        appendMetadataField(root, "Horizons disponibles", layer.availableTimes?.length
          ? [...new Set(layer.availableTimes.map(x => x.slice(0,4)))].join(" · ")
          : "2030 · 2050 · 2070 · 2090");
        appendMetadataField(root, "Périodes climatiques", "2030 : 2021–2040 · 2050 : 2041–2060 · 2070 : 2061–2080 · 2090 : 2081–2100");
      } else if (layer.scenario === "base") {
        appendMetadataField(root, "Période de référence", "1985–2014");
      }
    }
    appendMetadataField(root, "Limites d'interprétation", info.limits);

    const section = makeEl("div", "subsection");
    section.appendChild(makeEl("h3", null, "Fiche normalisée ISO 19115 / 19139"));
    const officialUrl = metadataLinks.get(id);
    // URL relative : reste valable si le portail change de machine ou de port.
    const xmlUrl = officialUrl || `${isoBase}${encodeURIComponent(info.file)}`;
    appendMetadataLink(section, "Consulter la fiche ISO 19139 ↗", xmlUrl);
    root.appendChild(section);

    const services = makeEl("div", "subsection");
    services.appendChild(makeEl("h3", null, "Services géographiques"));
    const cap = new URL(WMS, location.origin);
    cap.search = new URLSearchParams({SERVICE:"WMS", VERSION:"1.3.0", REQUEST:"GetCapabilities"}).toString();
    appendMetadataLink(services, "Consulter WMS GetCapabilities ↗", cap.toString());
    root.appendChild(services);
  }
  metadataSelect.addEventListener("change", renderMetadata);
  const infoNotice = document.querySelector("#panel-info > .info-note");
  if (infoNotice) infoNotice.textContent =
    "Fiches scientifiques et documents ISO 19139 associés aux couches publiées sur GeoServer.";

  const serviceLinks={
    linkWmsCapabilities:`${ROOT}/wms?service=WMS&request=GetCapabilities`,
    linkWfsCapabilities:`${ROOT}/ows?service=WFS&version=2.0.0&request=GetCapabilities`,
    linkWmtsCapabilities:`${ROOT}/gwc/service/wmts?service=WMTS&request=GetCapabilities&version=1.0.0`,
    linkWpsCapabilities:`${ROOT}/ows?service=WPS&version=1.0.0&request=GetCapabilities`
  };
  Object.entries(serviceLinks).forEach(([id,url])=>$(id).href=url);

  // ---------- NAVIGATION ----------
  function activatePanel(id){
    document.querySelectorAll(".topnav-btn").forEach(btn=>{btn.classList.toggle("active",btn.dataset.panel===id);});
    document.querySelectorAll(".panel").forEach(p=>p.classList.toggle("active",p.id===`panel-${id}`));
    if(innerWidth<=700)$("sidebar").classList.add("mobile-open");
  }
  document.querySelectorAll(".topnav-btn").forEach(btn=>btn.addEventListener("click",()=>activatePanel(btn.dataset.panel)));
  $("toggleSidebar").addEventListener("click",()=>$("sidebar").classList.toggle("mobile-open"));
  window.addEventListener("resize",()=>{mainMap.updateSize();rightMap.updateSize();});

  // ---------- INITIALISATION ----------
  refreshScenarios();setYear(2050);renderMetadata();renderCatalogue();renderLegends();
  setLayerActive("erosion_rusle",true);readCapabilities();
  // Le WPS RUSLE de référence peut être affiché immédiatement sans recalcul.
  // Il reste explicitement présenté comme une donnée ANTÉRIEURE, non un nouvel Execute.
  setFooter("Carte initialisée · WMS/WFS actifs");
})();
