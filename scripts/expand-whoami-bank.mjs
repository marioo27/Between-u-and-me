/**
 * Expand Who Am I banks with a broader mix of characters.
 * Keeps existing entries; merges by wiki id. Writes ES+EN front+back.
 *
 * Only real characters (fiction OR well-known public figures / ad mascots
 * that are treated as characters online). Animals/objects only if they are
 * named characters (e.g. Toothless, BMO, Lumière) — not generic “a dog”.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

/** @type {{ wiki: string, tags: string[], es: string, en: string }[]} */
const ADD = [
  // —— Series (protagonistas / antagonistas / secundarios) ——
  { wiki: 'Daenerys_Targaryen', tags: ['series'], es: 'Daenerys Targaryen', en: 'Daenerys Targaryen' },
  { wiki: 'Jon_Snow', tags: ['series'], es: 'Jon Nieve', en: 'Jon Snow' },
  { wiki: 'Tyrion_Lannister', tags: ['series'], es: 'Tyrion Lannister', en: 'Tyrion Lannister' },
  { wiki: 'Cersei_Lannister', tags: ['series'], es: 'Cersei Lannister', en: 'Cersei Lannister' },
  { wiki: 'Night_King', tags: ['series'], es: 'Rey de la Noche', en: 'Night King' },
  { wiki: 'Michael_Scott_(The_Office)', tags: ['series'], es: 'Michael Scott', en: 'Michael Scott' },
  { wiki: 'Dwight_Schrute', tags: ['series'], es: 'Dwight Schrute', en: 'Dwight Schrute' },
  { wiki: 'Joey_Tribbiani', tags: ['series'], es: 'Joey Tribbiani', en: 'Joey Tribbiani' },
  { wiki: 'Rachel_Green', tags: ['series'], es: 'Rachel Green', en: 'Rachel Green' },
  { wiki: 'Chandler_Bing', tags: ['series'], es: 'Chandler Bing', en: 'Chandler Bing' },
  { wiki: 'Saul_Goodman', tags: ['series'], es: 'Saul Goodman', en: 'Saul Goodman' },
  { wiki: 'Thomas_Shelby', tags: ['series'], es: 'Tommy Shelby', en: 'Tommy Shelby' },
  { wiki: 'Ted_Lasso', tags: ['series'], es: 'Ted Lasso', en: 'Ted Lasso' },
  { wiki: 'The_Professor_(Money_Heist)', tags: ['series'], es: 'El Profesor (La casa de papel)', en: 'The Professor (Money Heist)' },
  { wiki: 'Tokyo_(Money_Heist)', tags: ['series'], es: 'Tokyo (La casa de papel)', en: 'Tokyo (Money Heist)' },
  { wiki: 'Berlin_(Money_Heist)', tags: ['series'], es: 'Berlín (La casa de papel)', en: 'Berlin (Money Heist)' },
  { wiki: 'Seong_Gi-hun', tags: ['series'], es: 'Seong Gi-hun (El juego del calamar)', en: 'Seong Gi-hun (Squid Game)' },
  { wiki: 'Young-hee_(Squid_Game)', tags: ['series'], es: 'Young-hee (muñeca del calamar)', en: 'Young-hee (Squid Game doll)' },
  { wiki: 'Eleven_(Stranger_Things)', tags: ['series'], es: 'Eleven', en: 'Eleven' },
  { wiki: 'Vecna_(Stranger_Things)', tags: ['series'], es: 'Vecna', en: 'Vecna' },
  { wiki: 'Steve_Harrington', tags: ['series'], es: 'Steve Harrington', en: 'Steve Harrington' },
  { wiki: 'Aang', tags: ['series', 'cartoon'], es: 'Aang', en: 'Aang' },
  { wiki: 'Zuko', tags: ['series', 'cartoon'], es: 'Zuko', en: 'Zuko' },
  { wiki: 'Katara_(Avatar:_The_Last_Airbender)', tags: ['series', 'cartoon'], es: 'Katara', en: 'Katara' },
  { wiki: 'Appa_(Avatar:_The_Last_Airbender)', tags: ['series', 'cartoon'], es: 'Appa', en: 'Appa' },
  { wiki: 'Ladybug_(Miraculous_Ladybug)', tags: ['series', 'cartoon'], es: 'Ladybug (Prodigiosa)', en: 'Ladybug (Miraculous)' },
  { wiki: 'Cat_Noir', tags: ['series', 'cartoon'], es: 'Cat Noir', en: 'Cat Noir' },
  { wiki: 'Carmen_Sandiego', tags: ['series', 'cartoon'], es: 'Carmen Sandiego', en: 'Carmen Sandiego' },
  { wiki: 'He-Man', tags: ['cartoon'], es: 'He-Man', en: 'He-Man' },
  { wiki: 'Skeletor', tags: ['cartoon'], es: 'Skeletor', en: 'Skeletor' },

  // —— Cartoons / secundarios y villanos ——
  { wiki: 'Shaggy_Rogers', tags: ['cartoon'], es: 'Shaggy', en: 'Shaggy' },
  { wiki: 'Velma_Dinkley', tags: ['cartoon'], es: 'Vilma', en: 'Velma' },
  { wiki: 'Fred_Flintstone', tags: ['cartoon'], es: 'Pedro Picapiedra', en: 'Fred Flintstone' },
  { wiki: 'Barney_Rubble', tags: ['cartoon'], es: 'Pablo Mármol', en: 'Barney Rubble' },
  { wiki: 'Popeye', tags: ['cartoon'], es: 'Popeye', en: 'Popeye' },
  { wiki: 'Olive_Oyl', tags: ['cartoon'], es: 'Olivia Olivo', en: 'Olive Oyl' },
  { wiki: 'Betty_Boop', tags: ['cartoon'], es: 'Betty Boop', en: 'Betty Boop' },
  { wiki: 'Pink_Panther_(character)', tags: ['cartoon'], es: 'Pantera Rosa', en: 'Pink Panther' },
  { wiki: 'Papa_Smurf', tags: ['cartoon'], es: 'Papá Pitufo', en: 'Papa Smurf' },
  { wiki: 'Smurfette', tags: ['cartoon'], es: 'Pitufina', en: 'Smurfette' },
  { wiki: 'Gargamel', tags: ['cartoon'], es: 'Gargamel', en: 'Gargamel' },
  { wiki: "Dexter_(Dexter's_Laboratory)", tags: ['cartoon'], es: 'Dexter (Laboratorio)', en: "Dexter (Dexter's Lab)" },
  { wiki: 'Johnny_Bravo', tags: ['cartoon'], es: 'Johnny Bravo', en: 'Johnny Bravo' },
  { wiki: 'Samurai_Jack', tags: ['cartoon'], es: 'Samurai Jack', en: 'Samurai Jack' },
  { wiki: 'Princess_Bubblegum', tags: ['cartoon'], es: 'Princesa Chicle', en: 'Princess Bubblegum' },
  { wiki: 'Ice_King', tags: ['cartoon'], es: 'Rey Hielo', en: 'Ice King' },
  { wiki: 'BMO', tags: ['cartoon'], es: 'BMO', en: 'BMO' },
  { wiki: 'Dipper_Pines', tags: ['cartoon'], es: 'Dipper Pines', en: 'Dipper Pines' },
  { wiki: 'Mabel_Pines', tags: ['cartoon'], es: 'Mabel Pines', en: 'Mabel Pines' },
  { wiki: 'Bill_Cipher', tags: ['cartoon'], es: 'Bill Cipher', en: 'Bill Cipher' },
  { wiki: 'Grunkle_Stan', tags: ['cartoon'], es: 'Tío Stan', en: 'Grunkle Stan' },
  { wiki: 'Ben_Tennyson', tags: ['cartoon'], es: 'Ben 10', en: 'Ben 10' },
  { wiki: 'Kim_Possible', tags: ['cartoon'], es: 'Kim Possible', en: 'Kim Possible' },
  { wiki: 'Courage_the_Cowardly_Dog', tags: ['cartoon'], es: 'Coraje el perro cobarde', en: 'Courage the Cowardly Dog' },
  { wiki: 'Inspector_Gadget', tags: ['cartoon'], es: 'Inspector Gadget', en: 'Inspector Gadget' },
  { wiki: 'Edna_Mode', tags: ['disney', 'movies'], es: 'Edna Moda', en: 'Edna Mode' },

  // —— Disney / Pixar (héroes, villanos, secundarios, objetos-personaje) ——
  { wiki: 'Mirabel_Madrigal', tags: ['disney'], es: 'Mirabel Madrigal', en: 'Mirabel Madrigal' },
  { wiki: 'Bruno_Madrigal', tags: ['disney'], es: 'Bruno Madrigal', en: 'Bruno Madrigal' },
  { wiki: 'Joy_(Inside_Out)', tags: ['disney'], es: 'Alegría (Del revés)', en: 'Joy (Inside Out)' },
  { wiki: 'Sadness_(Inside_Out)', tags: ['disney'], es: 'Tristeza (Del revés)', en: 'Sadness (Inside Out)' },
  { wiki: 'Anger_(Inside_Out)', tags: ['disney'], es: 'Ira (Del revés)', en: 'Anger (Inside Out)' },
  { wiki: 'James_P._Sullivan', tags: ['disney'], es: 'Sullivan (Monstruos, S.A.)', en: 'Sulley (Monsters, Inc.)' },
  { wiki: 'Mike_Wazowski', tags: ['disney'], es: 'Mike Wazowski', en: 'Mike Wazowski' },
  { wiki: 'Boo_(Monsters,_Inc.)', tags: ['disney'], es: 'Boo (Monstruos, S.A.)', en: 'Boo (Monsters, Inc.)' },
  { wiki: 'Jessie_(Toy_Story)', tags: ['disney'], es: 'Jessie (Toy Story)', en: 'Jessie (Toy Story)' },
  { wiki: 'Rex_(Toy_Story)', tags: ['disney'], es: 'Rex (Toy Story)', en: 'Rex (Toy Story)' },
  { wiki: 'Hamm_(Toy_Story)', tags: ['disney'], es: 'Hamm', en: 'Hamm' },
  { wiki: 'Mr._Potato_Head', tags: ['disney'], es: 'Señor Patata', en: 'Mr. Potato Head' },
  { wiki: 'Remy_(Ratatouille)', tags: ['disney'], es: 'Remy (Ratatouille)', en: 'Remy (Ratatouille)' },
  { wiki: 'Carl_Fredricksen', tags: ['disney'], es: 'Carl Fredricksen', en: 'Carl Fredricksen' },
  { wiki: 'Dug_(Up)', tags: ['disney'], es: 'Dug (Up)', en: 'Dug (Up)' },
  { wiki: 'Mr._Incredible', tags: ['disney'], es: 'Señor Increíble', en: 'Mr. Incredible' },
  { wiki: 'Elastigirl', tags: ['disney'], es: 'Elastigirl', en: 'Elastigirl' },
  { wiki: 'Syndrome_(The_Incredibles)', tags: ['disney'], es: 'Síndrome', en: 'Syndrome' },
  { wiki: 'Miguel_Rivera', tags: ['disney'], es: 'Miguel (Coco)', en: 'Miguel (Coco)' },
  { wiki: 'Héctor_(Coco)', tags: ['disney'], es: 'Héctor (Coco)', en: 'Héctor (Coco)' },
  { wiki: 'Ernesto_de_la_Cruz', tags: ['disney'], es: 'Ernesto de la Cruz', en: 'Ernesto de la Cruz' },
  { wiki: 'Belle_(Disney_character)', tags: ['disney'], es: 'Bella', en: 'Belle' },
  { wiki: 'Beast_(Beauty_and_the_Beast)', tags: ['disney'], es: 'Bestia', en: 'Beast' },
  { wiki: 'Gaston_(Beauty_and_the_Beast)', tags: ['disney'], es: 'Gastón', en: 'Gaston' },
  { wiki: 'Lumiere_(Beauty_and_the_Beast)', tags: ['disney'], es: 'Lumière', en: 'Lumière' },
  { wiki: 'Ariel_(The_Little_Mermaid)', tags: ['disney'], es: 'Ariel', en: 'Ariel' },
  { wiki: 'Sebastian_(The_Little_Mermaid)', tags: ['disney'], es: 'Sebastián (La sirenita)', en: 'Sebastian (The Little Mermaid)' },
  { wiki: 'Flounder_(The_Little_Mermaid)', tags: ['disney'], es: 'Flounder', en: 'Flounder' },
  { wiki: 'Peter_Pan_(Disney_character)', tags: ['disney'], es: 'Peter Pan', en: 'Peter Pan' },
  { wiki: 'Captain_Hook', tags: ['disney'], es: 'Capitán Garfio', en: 'Captain Hook' },
  { wiki: 'Hades_(Disney)', tags: ['disney'], es: 'Hades (Hércules)', en: 'Hades (Hercules)' },
  { wiki: 'Hercules_(Disney_character)', tags: ['disney'], es: 'Hércules', en: 'Hercules' },
  { wiki: 'Megara_(Disney)', tags: ['disney'], es: 'Megara', en: 'Megara' },
  { wiki: 'Quasimodo', tags: ['disney'], es: 'Quasimodo', en: 'Quasimodo' },
  { wiki: 'Judge_Claude_Frollo', tags: ['disney'], es: 'Frollo', en: 'Frollo' },
  { wiki: 'Jack_Skellington', tags: ['disney'], es: 'Jack Skellington', en: 'Jack Skellington' },
  { wiki: 'Sally_(The_Nightmare_Before_Christmas)', tags: ['disney'], es: 'Sally', en: 'Sally' },
  { wiki: 'Merida_(Brave)', tags: ['disney'], es: 'Mérida', en: 'Merida' },
  { wiki: 'Flynn_Rider', tags: ['disney'], es: 'Flynn Rider', en: 'Flynn Rider' },
  { wiki: 'Pinocchio', tags: ['disney', 'books'], es: 'Pinocho', en: 'Pinocchio' },
  { wiki: 'Jiminy_Cricket', tags: ['disney'], es: 'Pepito Grillo', en: 'Jiminy Cricket' },
  { wiki: 'Dumbo', tags: ['disney'], es: 'Dumbo', en: 'Dumbo' },
  { wiki: 'Bambi', tags: ['disney'], es: 'Bambi', en: 'Bambi' },
  { wiki: 'Thumper_(Bambi)', tags: ['disney'], es: 'Tambor (Bambi)', en: 'Thumper' },

  // —— Cine (fáciles y complicados; villanos y secundarios) ——
  { wiki: 'Po_(Kung_Fu_Panda)', tags: ['movies'], es: 'Po (Kung Fu Panda)', en: 'Po (Kung Fu Panda)' },
  { wiki: 'Master_Shifu', tags: ['movies'], es: 'Maestro Shifu', en: 'Master Shifu' },
  { wiki: 'Toothless', tags: ['movies'], es: 'Desdentado', en: 'Toothless' },
  { wiki: 'Hiccup_Horrendous_Haddock_III', tags: ['movies'], es: 'Hipo', en: 'Hiccup' },
  { wiki: 'Gru_(Despicable_Me)', tags: ['movies'], es: 'Gru', en: 'Gru' },
  { wiki: 'Minions_(Despicable_Me)', tags: ['movies'], es: 'Minion', en: 'Minion' },
  { wiki: 'Alex_the_Lion', tags: ['movies'], es: 'Alex (Madagascar)', en: 'Alex (Madagascar)' },
  { wiki: 'King_Julien_XIII', tags: ['movies'], es: 'Rey Julien', en: 'King Julien' },
  { wiki: 'Sid_(Ice_Age)', tags: ['movies'], es: 'Sid (Ice Age)', en: 'Sid (Ice Age)' },
  { wiki: 'Scrat', tags: ['movies'], es: 'Scrat', en: 'Scrat' },
  { wiki: 'Manny_(Ice_Age)', tags: ['movies'], es: 'Manny (Ice Age)', en: 'Manny (Ice Age)' },
  { wiki: 'Willy_Wonka', tags: ['movies', 'books'], es: 'Willy Wonka', en: 'Willy Wonka' },
  { wiki: 'Mary_Poppins_(character)', tags: ['movies', 'books'], es: 'Mary Poppins', en: 'Mary Poppins' },
  { wiki: 'Matilda_Wormwood', tags: ['movies', 'books'], es: 'Matilda', en: 'Matilda' },
  { wiki: 'Coraline_Jones', tags: ['movies', 'books'], es: 'Coraline', en: 'Coraline' },
  { wiki: 'Edward_Scissorhands_(character)', tags: ['movies'], es: 'Eduardo Manostijeras', en: 'Edward Scissorhands' },
  { wiki: 'Neo_(The_Matrix)', tags: ['movies'], es: 'Neo', en: 'Neo' },
  { wiki: 'Morpheus_(The_Matrix)', tags: ['movies'], es: 'Morpheus', en: 'Morpheus' },
  { wiki: 'Trinity_(The_Matrix)', tags: ['movies'], es: 'Trinity', en: 'Trinity' },
  { wiki: 'Rocky_Balboa', tags: ['movies'], es: 'Rocky Balboa', en: 'Rocky Balboa' },
  { wiki: 'Vito_Corleone', tags: ['movies'], es: 'Vito Corleone', en: 'Vito Corleone' },
  { wiki: 'Hannibal_Lecter', tags: ['movies', 'books'], es: 'Hannibal Lecter', en: 'Hannibal Lecter' },
  { wiki: 'Freddy_Krueger', tags: ['movies'], es: 'Freddy Krueger', en: 'Freddy Krueger' },
  { wiki: 'Jason_Voorhees', tags: ['movies'], es: 'Jason Voorhees', en: 'Jason Voorhees' },
  { wiki: "Chucky_(Child's_Play)", tags: ['movies'], es: 'Chucky', en: 'Chucky' },
  { wiki: 'E.T._(character)', tags: ['movies'], es: 'E.T.', en: 'E.T.' },
  { wiki: 'Stay_Puft_Marshmallow_Man', tags: ['movies'], es: 'Marshmallow Man (Cazafantasmas)', en: 'Stay Puft Marshmallow Man' },
  { wiki: 'Kevin_McCallister', tags: ['movies'], es: 'Kevin McCallister', en: 'Kevin McCallister' },
  { wiki: 'Buddy_(Elf)', tags: ['movies'], es: 'Buddy (Elf)', en: 'Buddy (Elf)' },
  { wiki: 'Dorothy_Gale', tags: ['movies', 'books'], es: 'Dorothy (Oz)', en: 'Dorothy Gale' },
  { wiki: 'Wicked_Witch_of_the_West', tags: ['movies', 'books'], es: 'Bruja Mala del Oeste', en: 'Wicked Witch of the West' },
  { wiki: 'Scarecrow_(Oz)', tags: ['movies', 'books'], es: 'Espantapájaros (Oz)', en: 'Scarecrow (Oz)' },
  { wiki: "Alice_(Alice's_Adventures_in_Wonderland)", tags: ['books', 'movies'], es: 'Alicia (País de las Maravillas)', en: 'Alice (Wonderland)' },
  { wiki: 'Mad_Hatter', tags: ['books', 'movies'], es: 'Sombrerero Loco', en: 'Mad Hatter' },
  { wiki: 'Cheshire_Cat', tags: ['books', 'movies'], es: 'Gato de Cheshire', en: 'Cheshire Cat' },
  { wiki: "Queen_of_Hearts_(Alice's_Adventures_in_Wonderland)", tags: ['books', 'movies'], es: 'Reina de Corazones', en: 'Queen of Hearts' },
  { wiki: 'Aslan', tags: ['books', 'movies'], es: 'Aslan', en: 'Aslan' },
  { wiki: 'White_Witch', tags: ['books', 'movies'], es: 'Bruja Blanca', en: 'White Witch' },
  { wiki: 'Bilbo_Baggins', tags: ['books', 'movies'], es: 'Bilbo Bolsón', en: 'Bilbo Baggins' },
  { wiki: 'Samwise_Gamgee', tags: ['books', 'movies'], es: 'Sam Gamyi', en: 'Samwise Gamgee' },
  { wiki: 'Galadriel', tags: ['books', 'movies'], es: 'Galadriel', en: 'Galadriel' },
  { wiki: 'Saruman', tags: ['books', 'movies'], es: 'Saruman', en: 'Saruman' },
  { wiki: 'Rubeus_Hagrid', tags: ['books', 'movies'], es: 'Hagrid', en: 'Hagrid' },
  { wiki: 'Dobby', tags: ['books', 'movies'], es: 'Dobby', en: 'Dobby' },
  { wiki: 'Luna_Lovegood', tags: ['books', 'movies'], es: 'Luna Lovegood', en: 'Luna Lovegood' },
  { wiki: 'Bellatrix_Lestrange', tags: ['books', 'movies'], es: 'Bellatrix Lestrange', en: 'Bellatrix Lestrange' },
  { wiki: 'Ghost_(Marvel_Comics)', tags: ['marvel'], es: 'Ghost (Ant-Man)', en: 'Ghost (Ant-Man)' },
  { wiki: 'Mysterio', tags: ['marvel'], es: 'Mysterio', en: 'Mysterio' },
  { wiki: 'Erik_Killmonger', tags: ['marvel'], es: 'Killmonger', en: 'Killmonger' },
  { wiki: 'Ultron', tags: ['marvel'], es: 'Ultron', en: 'Ultron' },
  { wiki: 'Red_Skull', tags: ['marvel'], es: 'Red Skull', en: 'Red Skull' },
  { wiki: 'Penguin_(character)', tags: ['dc'], es: 'Pingüino', en: 'Penguin' },
  { wiki: 'Riddler', tags: ['dc'], es: 'Enigma (Riddler)', en: 'Riddler' },
  { wiki: 'Two-Face', tags: ['dc'], es: 'Dos Caras', en: 'Two-Face' },
  { wiki: 'Bane_(DC_Comics)', tags: ['dc'], es: 'Bane', en: 'Bane' },
  { wiki: 'Poison_Ivy', tags: ['dc'], es: 'Hiedra Venenosa', en: 'Poison Ivy' },
  { wiki: 'Green_Lantern', tags: ['dc'], es: 'Linterna Verde', en: 'Green Lantern' },
  { wiki: 'Cyborg_(DC_Comics)', tags: ['dc'], es: 'Cyborg', en: 'Cyborg' },
  { wiki: 'Shazam_(character)', tags: ['dc'], es: 'Shazam', en: 'Shazam' },

  // —— Anime extras ——
  { wiki: 'Bulma', tags: ['anime'], es: 'Bulma', en: 'Bulma' },
  { wiki: 'Trunks_(Dragon_Ball)', tags: ['anime'], es: 'Trunks', en: 'Trunks' },
  { wiki: 'Majin_Buu', tags: ['anime'], es: 'Majin Buu', en: 'Majin Buu' },
  { wiki: 'Cell_(Dragon_Ball)', tags: ['anime'], es: 'Cell', en: 'Cell' },
  { wiki: 'Itachi_Uchiha', tags: ['anime'], es: 'Itachi', en: 'Itachi' },
  { wiki: 'Sakura_Haruno', tags: ['anime'], es: 'Sakura', en: 'Sakura' },
  { wiki: 'Gaara', tags: ['anime'], es: 'Gaara', en: 'Gaara' },
  { wiki: 'Nami_(One_Piece)', tags: ['anime'], es: 'Nami', en: 'Nami' },
  { wiki: 'Sanji', tags: ['anime'], es: 'Sanji', en: 'Sanji' },
  { wiki: 'Tony_Tony_Chopper', tags: ['anime'], es: 'Chopper', en: 'Chopper' },
  { wiki: 'Mikasa_Ackerman', tags: ['anime'], es: 'Mikasa', en: 'Mikasa' },
  { wiki: 'All_Might', tags: ['anime'], es: 'All Might', en: 'All Might' },
  { wiki: 'Ochaco_Uraraka', tags: ['anime'], es: 'Uraraka', en: 'Uraraka' },
  { wiki: 'Spike_Spiegel', tags: ['anime'], es: 'Spike Spiegel', en: 'Spike Spiegel' },
  { wiki: 'Edward_Elric', tags: ['anime'], es: 'Edward Elric', en: 'Edward Elric' },
  { wiki: 'Light_Yagami', tags: ['anime'], es: 'Light Yagami', en: 'Light Yagami' },
  { wiki: 'L_(Death_Note)', tags: ['anime'], es: 'L (Death Note)', en: 'L (Death Note)' },
  { wiki: 'Gon_Freecss', tags: ['anime'], es: 'Gon', en: 'Gon' },
  { wiki: 'Killua_Zoldyck', tags: ['anime'], es: 'Killua', en: 'Killua' },
  { wiki: 'Ponyo', tags: ['anime'], es: 'Ponyo', en: 'Ponyo' },
  { wiki: "Howl_(Howl's_Moving_Castle)", tags: ['anime'], es: 'Howl', en: 'Howl' },
  { wiki: 'Calcifer', tags: ['anime'], es: 'Calcifer', en: 'Calcifer' },
  { wiki: "Jiji_(Kiki's_Delivery_Service)", tags: ['anime'], es: 'Jiji', en: 'Jiji' },

  // —— Videojuegos ——
  { wiki: 'Toad_(Nintendo)', tags: ['games'], es: 'Toad', en: 'Toad' },
  { wiki: 'Wario', tags: ['games'], es: 'Wario', en: 'Wario' },
  { wiki: 'Waluigi', tags: ['games'], es: 'Waluigi', en: 'Waluigi' },
  { wiki: 'Ganon', tags: ['games'], es: 'Ganon', en: 'Ganon' },
  { wiki: 'King_Dedede', tags: ['games'], es: 'Rey Dedede', en: 'King Dedede' },
  { wiki: 'Meta_Knight', tags: ['games'], es: 'Meta Knight', en: 'Meta Knight' },
  { wiki: 'Charmander', tags: ['games', 'anime'], es: 'Charmander', en: 'Charmander' },
  { wiki: 'Squirtle', tags: ['games', 'anime'], es: 'Squirtle', en: 'Squirtle' },
  { wiki: 'Bulbasaur', tags: ['games', 'anime'], es: 'Bulbasaur', en: 'Bulbasaur' },
  { wiki: 'Jigglypuff', tags: ['games', 'anime'], es: 'Jigglypuff', en: 'Jigglypuff' },
  { wiki: 'Snorlax', tags: ['games', 'anime'], es: 'Snorlax', en: 'Snorlax' },
  { wiki: 'Gengar', tags: ['games', 'anime'], es: 'Gengar', en: 'Gengar' },
  { wiki: 'Eevee', tags: ['games', 'anime'], es: 'Eevee', en: 'Eevee' },
  { wiki: 'Lucario', tags: ['games', 'anime'], es: 'Lucario', en: 'Lucario' },
  { wiki: 'Ryu_(Street_Fighter)', tags: ['games'], es: 'Ryu', en: 'Ryu' },
  { wiki: 'Chun-Li', tags: ['games'], es: 'Chun-Li', en: 'Chun-Li' },
  { wiki: 'Scorpion_(Mortal_Kombat)', tags: ['games'], es: 'Scorpion', en: 'Scorpion' },
  { wiki: 'Sub-Zero_(Mortal_Kombat)', tags: ['games'], es: 'Sub-Zero', en: 'Sub-Zero' },
  { wiki: 'Mega_Man', tags: ['games'], es: 'Mega Man', en: 'Mega Man' },
  { wiki: 'Pac-Man', tags: ['games'], es: 'Pac-Man', en: 'Pac-Man' },
  { wiki: 'Sans_(Undertale)', tags: ['games'], es: 'Sans', en: 'Sans' },
  { wiki: 'Cuphead', tags: ['games'], es: 'Cuphead', en: 'Cuphead' },
  { wiki: 'Aloy', tags: ['games'], es: 'Aloy', en: 'Aloy' },
  { wiki: 'Arthur_Morgan', tags: ['games'], es: 'Arthur Morgan', en: 'Arthur Morgan' },
  { wiki: 'Carl_Johnson', tags: ['games'], es: 'CJ (GTA)', en: 'CJ (GTA)' },
  { wiki: 'Agent_47', tags: ['games'], es: 'Agent 47', en: 'Agent 47' },
  { wiki: 'Ezio_Auditore_da_Firenze', tags: ['games'], es: 'Ezio Auditore', en: 'Ezio Auditore' },
  { wiki: 'Dante_(Devil_May_Cry)', tags: ['games'], es: 'Dante (Devil May Cry)', en: 'Dante (Devil May Cry)' },
  { wiki: 'Leon_S._Kennedy', tags: ['games'], es: 'Leon Kennedy', en: 'Leon Kennedy' },
  { wiki: 'Jill_Valentine', tags: ['games'], es: 'Jill Valentine', en: 'Jill Valentine' },
  { wiki: 'Gordon_Freeman', tags: ['games'], es: 'Gordon Freeman', en: 'Gordon Freeman' },
  { wiki: 'GLaDOS', tags: ['games'], es: 'GLaDOS', en: 'GLaDOS' },
  { wiki: 'Chell_(Portal)', tags: ['games'], es: 'Chell (Portal)', en: 'Chell (Portal)' },
  { wiki: 'Tracer_(Overwatch)', tags: ['games'], es: 'Tracer', en: 'Tracer' },
  { wiki: 'Tom_Nook', tags: ['games'], es: 'Tom Nook', en: 'Tom Nook' },
  { wiki: 'Banjo_(Banjo-Kazooie)', tags: ['games'], es: 'Banjo', en: 'Banjo' },
  { wiki: 'Rayman', tags: ['games'], es: 'Rayman', en: 'Rayman' },
  { wiki: 'Angry_Birds', tags: ['games'], es: 'Red (Angry Birds)', en: 'Red (Angry Birds)' },

  // —— Anuncios / mascotas-personaje ——
  { wiki: 'Geico_Gecko', tags: ['ads'], es: 'Gecko de Geico', en: 'Geico Gecko' },
  { wiki: "M&M's_(characters)", tags: ['ads'], es: 'M&M Rojo', en: 'Red M&M' },
  { wiki: "Cap'n_Crunch", tags: ['ads'], es: 'Capitán Crunch', en: "Cap'n Crunch" },
  { wiki: 'Toucan_Sam', tags: ['ads'], es: 'Sam el Tucán', en: 'Toucan Sam' },
  { wiki: 'Snap,_Crackle_and_Pop', tags: ['ads'], es: 'Snap (Kellogg’s)', en: 'Snap (Rice Krispies)' },
  { wiki: 'Colonel_Sanders', tags: ['ads', 'famous'], es: 'Coronel Sanders', en: 'Colonel Sanders' },
  { wiki: 'The_Burger_King_(mascot)', tags: ['ads'], es: 'Rey de Burger King', en: 'Burger King King' },
  { wiki: 'Julius_Pringles', tags: ['ads'], es: 'Señor Pringles', en: 'Pringles Man' },
  { wiki: 'Aflac_Duck', tags: ['ads'], es: 'Pato de Aflac', en: 'Aflac Duck' },
  { wiki: 'Juan_Valdez_(character)', tags: ['ads'], es: 'Juan Valdez', en: 'Juan Valdez' },

  // —— Famosos (cantantes, actores, deportistas, España + mundo) ——
  { wiki: 'Adele', tags: ['famous'], es: 'Adele', en: 'Adele' },
  { wiki: 'Ed_Sheeran', tags: ['famous'], es: 'Ed Sheeran', en: 'Ed Sheeran' },
  { wiki: 'Bruno_Mars', tags: ['famous'], es: 'Bruno Mars', en: 'Bruno Mars' },
  { wiki: 'Lady_Gaga', tags: ['famous'], es: 'Lady Gaga', en: 'Lady Gaga' },
  { wiki: 'Justin_Bieber', tags: ['famous'], es: 'Justin Bieber', en: 'Justin Bieber' },
  { wiki: 'Ariana_Grande', tags: ['famous'], es: 'Ariana Grande', en: 'Ariana Grande' },
  { wiki: 'Harry_Styles', tags: ['famous'], es: 'Harry Styles', en: 'Harry Styles' },
  { wiki: 'Karol_G', tags: ['famous'], es: 'Karol G', en: 'Karol G' },
  { wiki: 'J_Balvin', tags: ['famous'], es: 'J Balvin', en: 'J Balvin' },
  { wiki: 'Daddy_Yankee', tags: ['famous'], es: 'Daddy Yankee', en: 'Daddy Yankee' },
  { wiki: 'Aitana_(singer)', tags: ['famous'], es: 'Aitana', en: 'Aitana' },
  { wiki: 'Quevedo_(singer)', tags: ['famous'], es: 'Quevedo', en: 'Quevedo' },
  { wiki: 'C._Tangana', tags: ['famous'], es: 'C. Tangana', en: 'C. Tangana' },
  { wiki: 'Alejandro_Sanz', tags: ['famous'], es: 'Alejandro Sanz', en: 'Alejandro Sanz' },
  { wiki: 'Julio_Iglesias', tags: ['famous'], es: 'Julio Iglesias', en: 'Julio Iglesias' },
  { wiki: 'Enrique_Iglesias', tags: ['famous'], es: 'Enrique Iglesias', en: 'Enrique Iglesias' },
  { wiki: 'Penélope_Cruz', tags: ['famous'], es: 'Penélope Cruz', en: 'Penélope Cruz' },
  { wiki: 'Antonio_Banderas', tags: ['famous'], es: 'Antonio Banderas', en: 'Antonio Banderas' },
  { wiki: 'Javier_Bardem', tags: ['famous'], es: 'Javier Bardem', en: 'Javier Bardem' },
  { wiki: 'Fernando_Alonso', tags: ['famous'], es: 'Fernando Alonso', en: 'Fernando Alonso' },
  { wiki: 'Pau_Gasol', tags: ['famous'], es: 'Pau Gasol', en: 'Pau Gasol' },
  { wiki: 'Chiquito_de_la_Calzada', tags: ['famous'], es: 'Chiquito de la Calzada', en: 'Chiquito de la Calzada' },
  { wiki: 'Will_Smith', tags: ['famous'], es: 'Will Smith', en: 'Will Smith' },
  { wiki: 'Leonardo_DiCaprio', tags: ['famous'], es: 'Leonardo DiCaprio', en: 'Leonardo DiCaprio' },
  { wiki: 'Brad_Pitt', tags: ['famous'], es: 'Brad Pitt', en: 'Brad Pitt' },
  { wiki: 'Angelina_Jolie', tags: ['famous'], es: 'Angelina Jolie', en: 'Angelina Jolie' },
  { wiki: 'Tom_Cruise', tags: ['famous'], es: 'Tom Cruise', en: 'Tom Cruise' },
  { wiki: 'Johnny_Depp', tags: ['famous'], es: 'Johnny Depp', en: 'Johnny Depp' },
  { wiki: 'Emma_Watson', tags: ['famous'], es: 'Emma Watson', en: 'Emma Watson' },
  { wiki: 'Daniel_Radcliffe', tags: ['famous'], es: 'Daniel Radcliffe', en: 'Daniel Radcliffe' },
  { wiki: 'Robert_Downey_Jr.', tags: ['famous'], es: 'Robert Downey Jr.', en: 'Robert Downey Jr.' },
  { wiki: 'Chris_Hemsworth', tags: ['famous'], es: 'Chris Hemsworth', en: 'Chris Hemsworth' },
  { wiki: 'Chris_Evans_(actor)', tags: ['famous'], es: 'Chris Evans', en: 'Chris Evans' },
  { wiki: 'Margot_Robbie', tags: ['famous'], es: 'Margot Robbie', en: 'Margot Robbie' },
  { wiki: 'Gal_Gadot', tags: ['famous'], es: 'Gal Gadot', en: 'Gal Gadot' },
  { wiki: 'Henry_Cavill', tags: ['famous'], es: 'Henry Cavill', en: 'Henry Cavill' },
  { wiki: 'Millie_Bobby_Brown', tags: ['famous'], es: 'Millie Bobby Brown', en: 'Millie Bobby Brown' },
  { wiki: 'Morgan_Freeman', tags: ['famous'], es: 'Morgan Freeman', en: 'Morgan Freeman' },
  { wiki: 'Samuel_L._Jackson', tags: ['famous'], es: 'Samuel L. Jackson', en: 'Samuel L. Jackson' },
  { wiki: 'Jackie_Chan', tags: ['famous'], es: 'Jackie Chan', en: 'Jackie Chan' },
  { wiki: 'Stephen_Hawking', tags: ['famous'], es: 'Stephen Hawking', en: 'Stephen Hawking' },
  { wiki: 'Greta_Thunberg', tags: ['famous'], es: 'Greta Thunberg', en: 'Greta Thunberg' },
  { wiki: 'Pope_Francis', tags: ['famous'], es: 'Papa Francisco', en: 'Pope Francis' },
  { wiki: 'Queen_Elizabeth_II', tags: ['famous'], es: 'Isabel II', en: 'Queen Elizabeth II' },
  { wiki: 'Cleopatra', tags: ['famous'], es: 'Cleopatra', en: 'Cleopatra' },
];

/** Rename / Spain Spanish fixes for existing ES entries (by wiki). */
const ES_RENAMES = {
  'Donkey_(Shrek)': 'Burro (Shrek)',
  Princess_Leia: 'Princesa Leia',
  Fa_Mulan: 'Mulán',
};

function load(rel) {
  return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
}

function save(rel, data) {
  fs.writeFileSync(path.join(root, rel), `${JSON.stringify(data, null, 2)}\n`);
}

function main() {
  const files = {
    esFront: 'frontend/public/data/whoami-es.json',
    enFront: 'frontend/public/data/whoami-en.json',
    esBack: 'backend/data/whoami-es.json',
    enBack: 'backend/data/whoami-en.json',
  };

  let es = load(files.esFront);
  let en = load(files.enFront);

  for (const c of es) {
    if (ES_RENAMES[c.wiki]) c.name = ES_RENAMES[c.wiki];
  }

  const existing = new Set(es.map((c) => c.wiki));
  let added = 0;
  const skipped = [];

  for (const row of ADD) {
    const wiki = row.wiki;
    if (existing.has(wiki)) {
      skipped.push(row.es);
      continue;
    }

    es.push({ name: row.es, wiki, tags: row.tags });
    en.push({ name: row.en, wiki, tags: row.tags });
    existing.add(wiki);
    added += 1;
  }

  if (es.length !== en.length) {
    throw new Error(`length mismatch ES ${es.length} EN ${en.length}`);
  }

  // Keep EN wiki-aligned names if ES renamed by wiki already present
  const enByWiki = new Map(en.map((c) => [c.wiki, c]));
  for (const c of es) {
    if (!enByWiki.has(c.wiki)) {
      throw new Error(`EN missing wiki ${c.wiki}`);
    }
  }

  save(files.esFront, es);
  save(files.enFront, en);
  save(files.esBack, es);
  save(files.enBack, en);

  const tags = new Map();
  for (const c of es) for (const t of c.tags || []) tags.set(t, (tags.get(t) || 0) + 1);

  console.log('total', es.length);
  console.log('added', added);
  console.log('skipped (already had)', skipped.length, skipped.slice(0, 15).join(', '));
  console.log(
    'tags',
    [...tags.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([k, v]) => `${k}:${v}`)
      .join(' | '),
  );
}

main();
