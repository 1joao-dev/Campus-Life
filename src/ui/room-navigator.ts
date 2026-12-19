import { PLACE_LIST, type PlaceId } from '../game/world/locations';
import { roomThumbnail } from './room-thumbnail';

export type RoomFilter = 'all' | 'favorites' | 'visited';
const FAVORITES_KEY='campus-life-favorite-rooms-v1';
export function loadFavorites():Set<PlaceId>{
  try{
    const data:unknown=JSON.parse(localStorage.getItem(FAVORITES_KEY)??'[]');
    return new Set(Array.isArray(data)?PLACE_LIST.filter(p=>data.includes(p.id)).map(p=>p.id):[]);
  }catch{return new Set();}
}
export function matchingPlaces(query:string,filter:RoomFilter,visited:ReadonlySet<PlaceId>,favorites:ReadonlySet<PlaceId>){
  const normal=(v:string)=>v.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const term=normal(query.trim());
  return PLACE_LIST.filter(p=>(filter==='all'||(filter==='visited'?visited:favorites).has(p.id))&&normal(p.name+' '+p.description).includes(term));
}
export function mountRoomNavigator(container:HTMLElement,current:PlaceId,visited:ReadonlySet<PlaceId>,travel:(id:PlaceId)=>void):void{
  const favorites=loadFavorites();
  let filter:RoomFilter='all',query='';
  container.innerHTML='<div class="navigator-tools"><input id="room-search" type="search" placeholder="Buscar um local" aria-label="Buscar um local" autocomplete="off"><div class="room-filters" role="group" aria-label="Filtrar locais"><button type="button" data-room-filter="all" aria-pressed="true">Todos</button><button type="button" data-room-filter="favorites" aria-pressed="false">Favoritos</button><button type="button" data-room-filter="visited" aria-pressed="false">Visitados</button></div></div><div class="room-grid" id="room-grid"></div><p class="panel-note">Ambientes virtuais inspirados na vida acadêmica. Não são uma planta oficial do campus.</p>';
  const grid=container.querySelector<HTMLElement>('#room-grid')!;
  const render=():void=>{
    const places=matchingPlaces(query,filter,visited,favorites);
    grid.innerHTML=places.length?places.map(p=>`<article class="room-card ${p.id===current?'is-current':''}"><button class="room-enter" data-room="${p.id}" type="button" ${p.id===current?'disabled aria-current="location"':''} aria-label="${p.id===current?'Você está em':'Entrar em'} ${p.name}"><img src="${roomThumbnail(p)}" alt="" width="144" height="88"><span class="room-meta"><strong>${p.name}</strong><small>${p.id===current?'Você está aqui':p.description}</small></span></button><button type="button" class="room-favorite" data-room-favorite="${p.id}" aria-pressed="${favorites.has(p.id)}" aria-label="${favorites.has(p.id)?'Remover dos favoritos:':'Favoritar:'} ${p.name}">${favorites.has(p.id)?'★':'☆'}</button></article>`).join(''):'<p class="room-empty">Nenhum local encontrado.</p>';
    grid.querySelectorAll<HTMLButtonElement>('[data-room]').forEach(btn=>btn.addEventListener('click',()=>travel(btn.dataset.room as PlaceId)));
    grid.querySelectorAll<HTMLButtonElement>('[data-room-favorite]').forEach(btn=>btn.addEventListener('click',()=>{
      const id=btn.dataset.roomFavorite as PlaceId;
      if(favorites.has(id))favorites.delete(id);else favorites.add(id);
      try{localStorage.setItem(FAVORITES_KEY,JSON.stringify([...favorites]));}catch{/* session only */}
      render();
      grid.querySelector<HTMLButtonElement>(`[data-room-favorite="${id}"]`)?.focus();
    }));
  };
  container.querySelector<HTMLInputElement>('#room-search')!.addEventListener('input',e=>{query=(e.target as HTMLInputElement).value;render();});
  container.querySelectorAll<HTMLButtonElement>('[data-room-filter]').forEach(btn=>btn.addEventListener('click',()=>{
    filter=btn.dataset.roomFilter as RoomFilter;
    container.querySelectorAll('[data-room-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));render();
  }));
  render();
}
