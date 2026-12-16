import { exhibits, hallShelf, labBuilds, realmAwards, upstreamWork } from '../overworld/exhibits';
export { publicResume } from '../overworld/exhibits';
export const worlds = [
  { id:'home', name:'Home', sub:'Builder’s Cabin · About me', seed:'Bhoomik’s Litematica build', icon:'cabin' },
  { id:'trophy', name:'Trophy Room', sub:'Projects · Hackathons · Awards', seed:'Mountain stronghold', icon:'trophy' },
  { id:'wilds', name:'Wildermere', sub:'Streamed terrain · Caves · Creative building', seed:'Creative · Random or custom seed', icon:'compass' },
  { id:'lab', name:'Redstone Lab', sub:'Live builds · Experiments · Open source', seed:'Copper workshop', icon:'lab' },
] as const;
export type WorldId = typeof worlds[number]['id'];
export type Spot = { title:string; detail:string; href?:string; icon:string; x:number; z:number; y?:number; color:string };
const p = (title:string,detail:string,icon:string,x:number,z:number,color:string,href?:string):Spot=>({title,detail,icon,x,z,color,href});
export const spots:Record<WorldId,Spot[]> = {
  home:[
    p('Bhoomik Sevta','CSE student in Jaipur. I build local AI tools, review workflows, and controls for automated decisions.','cabin',0,0,'#ffcf80'),
    p('Vidhema Technologies','Python Development Intern. Built role-based attendance and reporting in Django, including face and gesture check-in.','book',0,0,'#91d6e8'),
    p('JECRC University','B.Tech in Computer Science and Engineering (AI/ML). 10+ hackathons participated in, three awards.','gem',0,0,'#a0e98a'),
  ],
  trophy:[
    ...exhibits.slice(0,4).map((e,i)=>p(e.title,e.detail,['gem','shield','star','book'][i],i%2===0?-3.25:3.25,-18-Math.floor(i/2)*5,e.color,e.href??undefined)),
    ...realmAwards.map((a,i)=>p(a.title,a.mark+' · '+a.detail,'trophy',(i-1)*3,-27,'#ffd36d')),
  ],
  wilds:[],
  lab:[...hallShelf,...labBuilds,...upstreamWork].map((e,i)=>p(
    e.title,e.detail,i>=11?'book':'gem',(i%2===0?-1:1)*3,-7-Math.floor(i/2)*3,
    i<5?'#9ce6ff':i<11?'#ffb276':'#a4f1df',e.href)),
};
