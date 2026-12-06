// Personagens genéricos fixos (desenhados em SVG, sem imagens externas).
// O valor salvo no avatar do jogador é "icon:<id>" (ver GENERIC_ICON_IDS).
import { GENERIC_ICON_IDS } from '../../shared/constants.js';

const NAMES = {
  raposa: 'Raposa', gato: 'Gato', panda: 'Panda', robo: 'Robô', astronauta: 'Astronauta',
  pinguim: 'Pinguim', sapo: 'Sapo', coruja: 'Coruja', urso: 'Urso', dino: 'Dino',
  unicornio: 'Unicórnio', estrela: 'Estrela',
};
export const CHARACTERS = GENERIC_ICON_IDS.map((id) => ({ id, name: NAMES[id] || id }));

const eye = (cx) => <circle cx={cx} cy={29} r={2.3} fill="#2b2540" />;
const smile = <path d="M28 36 Q32 39.5 36 36" fill="none" stroke="#2b2540" strokeWidth={2} strokeLinecap="round" />;
const cheeks = (<><circle cx={21} cy={34} r={2.6} fill="#ff9db1" opacity={0.75} /><circle cx={43} cy={34} r={2.6} fill="#ff9db1" opacity={0.75} /></>);
const body = (fill) => (<><rect x={20} y={42} width={24} height={16} rx={7} fill={fill} /><ellipse cx={25} cy={59} rx={5} ry={2.6} fill="#2b2540" opacity={0.55} /><ellipse cx={39} cy={59} rx={5} ry={2.6} fill="#2b2540" opacity={0.55} /></>);

function art(id) {
  switch (id) {
    case 'gato': return (<>
      <polygon points="18,18 21,5 30,13" fill="#8b93a7" /><polygon points="46,18 43,5 34,13" fill="#8b93a7" />
      <polygon points="21,14 22.5,8.5 26,12.5" fill="#ffb6c9" /><polygon points="43,14 41.5,8.5 38,12.5" fill="#ffb6c9" />
      {body('#8b93a7')}<circle cx={32} cy={30} r={16} fill="#aeb6c6" />{eye(26)}{eye(38)}{smile}{cheeks}
      <path d="M14 33h6M15 38l5-1M50 33h-6M49 38l-5-1" stroke="#2b2540" strokeWidth={1.4} strokeLinecap="round" opacity={0.6} />
    </>);
    case 'panda': return (<>
      <circle cx={17} cy={16} r={6.5} fill="#33333d" /><circle cx={47} cy={16} r={6.5} fill="#33333d" />
      {body('#d9dbe3')}<circle cx={32} cy={30} r={16} fill="#ffffff" stroke="#d9dbe3" />
      <circle cx={26} cy={29} r={4.6} fill="#33333d" /><circle cx={38} cy={29} r={4.6} fill="#33333d" />
      <circle cx={26} cy={29} r={1.9} fill="#fff" /><circle cx={38} cy={29} r={1.9} fill="#fff" />
      <ellipse cx={32} cy={37} rx={3} ry={2} fill="#33333d" />{cheeks}
    </>);
    case 'robo': return (<>
      <line x1={32} y1={14} x2={32} y2={7} stroke="#6b8299" strokeWidth={2.5} /><circle cx={32} cy={6} r={3} fill="#39d0d8" />
      {body('#7d99b5')}<rect x={15} y={14} width={34} height={31} rx={9} fill="#a8bdd2" stroke="#6b8299" strokeWidth={1.6} />
      <rect x={20} y={23} width={24} height={11} rx={5.5} fill="#20303f" />
      <circle cx={27} cy={28.5} r={2.4} fill="#39d0d8" /><circle cx={37} cy={28.5} r={2.4} fill="#39d0d8" />
      <rect x={27} y={39} width={10} height={3} rx={1.5} fill="#20303f" opacity={0.75} />
    </>);
    case 'astronauta': return (<>
      {body('#e8edf5')}<rect x={27} y={44} width={10} height={4} fill="#e5484d" />
      <circle cx={32} cy={30} r={18} fill="#eef2f7" stroke="#b9c4d4" strokeWidth={2} />
      <circle cx={32} cy={30} r={12.5} fill="#ffdcba" /><path d="M20 27 Q32 16 44 27 Q38 21 32 23 Q26 21 20 27Z" fill="#8a5a33" />
      {eye(28)}{eye(36)}{smile}{cheeks}
    </>);
    case 'pinguim': return (<>
      <ellipse cx={23} cy={59} rx={5} ry={2.6} fill="#f59e0b" /><ellipse cx={41} cy={59} rx={5} ry={2.6} fill="#f59e0b" />
      <rect x={20} y={42} width={24} height={17} rx={8} fill="#2b3a55" />
      <ellipse cx={32} cy={33} rx={16} ry={19} fill="#2b3a55" /><ellipse cx={32} cy={37} rx={10.5} ry={13} fill="#ffffff" />
      {eye(27)}{eye(37)}<polygon points="29,34 35,34 32,38" fill="#f59e0b" />{cheeks}
    </>);
    case 'sapo': return (<>
      {body('#4da53d')}<ellipse cx={32} cy={32} rx={19} ry={14} fill="#67c24a" />
      <circle cx={21} cy={19} r={6} fill="#fff" /><circle cx={43} cy={19} r={6} fill="#fff" />
      <circle cx={21} cy={20} r={3} fill="#2b2540" /><circle cx={43} cy={20} r={3} fill="#2b2540" />
      <path d="M23 36 Q32 42 41 36" fill="none" stroke="#2b2540" strokeWidth={2} strokeLinecap="round" />{cheeks}
    </>);
    case 'coruja': return (<>
      <polygon points="18,16 23,6 28,14" fill="#7c5cbf" /><polygon points="46,16 41,6 36,14" fill="#7c5cbf" />
      {body('#7c5cbf')}<rect x={16} y={13} width={32} height={36} rx={15} fill="#8a6bbf" />
      <circle cx={25} cy={28} r={7} fill="#fff4e0" /><circle cx={39} cy={28} r={7} fill="#fff4e0" />
      <circle cx={25} cy={29} r={2.8} fill="#2b2540" /><circle cx={39} cy={29} r={2.8} fill="#2b2540" />
      <polygon points="29,35 35,35 32,39" fill="#f59e0b" />
      <circle cx={32} cy={44} r={1.6} fill="#ffffff" opacity={0.7} /><circle cx={27} cy={47} r={1.4} fill="#ffffff" opacity={0.7} /><circle cx={37} cy={47} r={1.4} fill="#ffffff" opacity={0.7} />
    </>);
    case 'urso': return (<>
      <circle cx={18} cy={15} r={6.5} fill="#a97c50" /><circle cx={46} cy={15} r={6.5} fill="#a97c50" />
      <circle cx={18} cy={15} r={3} fill="#e3c496" /><circle cx={46} cy={15} r={3} fill="#e3c496" />
      {body('#8a6540')}<circle cx={32} cy={30} r={16} fill="#a97c50" />
      {eye(26)}{eye(38)}<ellipse cx={32} cy={36} rx={7} ry={5} fill="#e3c496" /><ellipse cx={32} cy={34} rx={2.6} ry={1.8} fill="#4a3220" />{cheeks}
    </>);
    case 'dino': return (<>
      <polygon points="20,16 24,7 28,15" fill="#2f8f4e" /><polygon points="30,13 34,5 38,13" fill="#2f8f4e" /><polygon points="40,15 44,8 46,17" fill="#2f8f4e" />
      {body('#4da35e')}<ellipse cx={32} cy={31} rx={17} ry={15} fill="#63b96f" />
      <ellipse cx={32} cy={36} rx={10} ry={6} fill="#bfe8c8" />{eye(26)}{eye(38)}
      <circle cx={28} cy={34} r={1.3} fill="#2b2540" opacity={0.7} /><circle cx={36} cy={34} r={1.3} fill="#2b2540" opacity={0.7} />{cheeks}
    </>);
    case 'unicornio': return (<>
      <polygon points="29,14 32,2 35,14" fill="#ffc93c" /><polygon points="18,18 21,9 27,14" fill="#fbcfe8" /><polygon points="46,18 43,9 37,14" fill="#fbcfe8" />
      {body('#f9a8d4')}<circle cx={32} cy={30} r={16} fill="#fff7fb" stroke="#fbcfe8" />
      <path d="M16 24 Q10 30 15 38" fill="none" stroke="#f472b6" strokeWidth={4} strokeLinecap="round" />
      <path d="M48 24 Q54 30 49 38" fill="none" stroke="#a78bfa" strokeWidth={4} strokeLinecap="round" />
      {eye(26)}{eye(38)}{smile}{cheeks}<path d="M40 36l1.6 3.2L45 40l-2.4 2.4.6 3.6L40 44l-3.2 2 .6-3.6L35 40l3.4-.8Z" fill="#ffc93c" transform="translate(-3 -5) scale(0.7)" opacity={0} />
    </>);
    case 'estrela': return (<>
      {body('#e8a912')} 
      <polygon points="32,6 38.5,20.5 54,21.5 42,31.5 45.5,46.5 32,38.5 18.5,46.5 22,31.5 10,21.5 25.5,20.5" fill="#ffc93c" stroke="#e8a912" strokeWidth={2} strokeLinejoin="round" />
      {eye(27)}{eye(37)}{smile}{cheeks}
    </>);
    case 'raposa':
    default: return (<>
      <polygon points="18,18 21,4 31,12" fill="#e87d2e" /><polygon points="46,18 43,4 33,12" fill="#e87d2e" />
      <polygon points="21.5,13.5 22.8,8 26.5,11.8" fill="#ffe3bd" /><polygon points="42.5,13.5 41.2,8 37.5,11.8" fill="#ffe3bd" />
      {body('#e87d2e')}<circle cx={32} cy={30} r={16} fill="#f59a3c" />
      <ellipse cx={32} cy={35} rx={9.5} ry={6.5} fill="#fff3e0" />{eye(26)}{eye(38)}
      <ellipse cx={32} cy={33.5} rx={2.8} ry={2} fill="#2b2540" />{cheeks}
    </>);
  }
}

export default function CharacterIcon({ id, size = 32, className = '' }) {
  return (
    <svg className={`dh-charicon ${className}`} width={size} height={size} viewBox="0 0 64 64" role="img" aria-hidden="true" focusable="false">
      {art(id)}
    </svg>
  );
}
