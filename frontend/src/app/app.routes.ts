import { Routes } from '@angular/router';
import { Credits } from './pages/credits/credits';
import { Home } from './pages/home/home';
import { Impostor } from './pages/impostor/impostor';
import { Nhie } from './pages/neverHaveIEver/nhie';
import { NotFound } from './pages/not-found/not-found';
import { Personalization } from './pages/personalization/personalization';
import { RoomHub } from './pages/room/room-hub';
import { RoomShell } from './pages/room/room-shell';
import { Draft } from './pages/draft/draft';
import { NameDraw } from './pages/name-draw/name-draw';
import { RandomNumber } from './pages/random-number/random-number';
import { SingerRealname } from './pages/singer-realname/singer-realname';
import { WhoAmI } from './pages/whoAmI/whoami';

export const routes: Routes = [
  { path: '', component: Home, data: { page: 'home' } },
  { path: 'nhie', component: Nhie, data: { page: 'nhie' } },
  { path: 'impostor', component: Impostor, data: { page: 'impostor' } },
  { path: 'whoami', component: WhoAmI, data: { page: 'whoami' } },
  { path: 'cantante', component: SingerRealname, data: { page: 'cantante' } },
  { path: 'draft', component: Draft, data: { page: 'draft' } },
  { path: 'aleatorio', component: RandomNumber, data: { page: 'rng' } },
  { path: 'nombres', component: NameDraw, data: { page: 'names' } },
  { path: 'personalizacion', component: Personalization, data: { page: 'personalization' } },
  { path: 'creditos', component: Credits, data: { page: 'credits' } },
  { path: 'room', component: RoomHub, data: { page: 'room' } },
  { path: 'room/:code', component: RoomShell, data: { page: 'room' } },
  { path: '**', component: NotFound, data: { page: 'notFound' } },
];
