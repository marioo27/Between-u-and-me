import { Routes } from '@angular/router';
import { Credits } from './pages/credits/credits';
import { Home } from './pages/home/home';
import { Impostor } from './pages/impostor/impostor';
import { Nhie } from './pages/neverHaveIEver/nhie';
import { Personalization } from './pages/personalization/personalization';
import { RoomHub } from './pages/room/room-hub';
import { RoomShell } from './pages/room/room-shell';
import { Draft } from './pages/draft/draft';
import { SingerRealname } from './pages/singer-realname/singer-realname';
import { WhoAmI } from './pages/whoAmI/whoami';

export const routes: Routes = [
  { path: '', component: Home },
  { path: 'nhie', component: Nhie },
  { path: 'impostor', component: Impostor },
  { path: 'whoami', component: WhoAmI },
  { path: 'cantante', component: SingerRealname },
  { path: 'draft', component: Draft },
  { path: 'personalizacion', component: Personalization },
  { path: 'creditos', component: Credits },
  { path: 'room', component: RoomHub },
  { path: 'room/:code', component: RoomShell },
  { path: '**', redirectTo: '' },
];
