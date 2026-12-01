(function(){"use strict";
const palettes={"aizome":{"name":"Aizome 藍染","desc":"Indaco, arancio rame e carta fredda. Ispirato alla tintura tradizionale giapponese.","dark":["#151c27","#202b39","#29374a","#354459","#e9edf2","#afbdce","#f19a61","#a9bfdc","#293b54","#4b3329","#f6d4bb","#20160f"],"light":["#e3e7ed","#f0f2f5","#e7ebf0","#c1cbd8","#243245","#526177","#984318","#425d80","#d1dbe8","#f2ddcf","#733a1d","#ffffff"]},"naruto":{"name":"Naruto","desc":"Antracite e blu notte, con arancio più vivace. Nessun fondo arancione.","dark":["#171a20","#232831","#2e3644","#3d4859","#f0eee9","#b8bdc7","#ff9c49","#b1c8ed","#26364d","#4d3323","#fbd3a9","#25170b"],"light":["#e6e5e2","#f2f1ee","#e8e7e4","#c5c6cb","#252a32","#565e69","#9f4208","#425c86","#d8e0ec","#f4dfce","#71340e","#ffffff"]},"washi":{"name":"Washi 和紙","desc":"Toni della carta e dell'inchiostro sumi, con accenti terracotta.","dark":["#211e1c","#2d2926","#39332e","#51473e","#ede5da","#c3b4a6","#ed9d73","#c7b9a5","#3b342e","#50382d","#f0d2b7","#24170f"],"light":["#e8e1d6","#f2ede4","#eae3d8","#cbbfb0","#352d27","#66594e","#984522","#62564b","#e0d6c9","#f1dace","#75391f","#ffffff"]}};
const key="tabi-appearance-v1";
function valid(v){return v&&Object.hasOwn(palettes,v.palette)&&["dark","light","system"].includes(v.mode)}
let state={palette:"aizome",mode:"dark"};
try{const stored=JSON.parse(localStorage.getItem(key)||"null");if(valid(stored))state=stored}catch{}
const media=window.matchMedia("(prefers-color-scheme: light)");
function apply(){const root=document.documentElement;root.dataset.palette=state.palette;root.dataset.mode=state.mode;const light=state.mode==="light"||(state.mode==="system"&&media.matches);document.querySelector('meta[name="theme-color"]')?.setAttribute("content",palettes[state.palette][light?"light":"dark"][0])}
function set(v){if(!valid(v))return false;state={palette:v.palette,mode:v.mode};try{localStorage.setItem(key,JSON.stringify(state))}catch{}apply();return true}
apply();media.addEventListener?.("change",apply);window.TABI_APPEARANCE={palettes,get:()=>({...state}),set};
})();
