import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

/** Large roster of stage names for autocomplete (not limited to Who Am I). */
const artists = `
Aitana
Alejandro Sanz
Amaia
Ana Mena
Ana Guerra
Antonio Orozco
Antonio José
Arde Bogotá
Álvaro Soler
Álvaro Díaz
Álvaro de Luna
Bad Bunny
Bad Gyal
Becky G
Belinda
Beret
Bizarrap
C. Tangana
Cali y El Dandee
Camilo
Carlos Vives
Cazzu
Celia Cruz
Chayanne
Chencho Corleone
Chenoa
Cruz Cafuné
Daddy Yankee
Dani Martín
Danna Paola
David Bisbal
David Bustamante
Dellafuente
Diego Torres
Don Omar
Duki
Eladio Carrión
El Canto del Loco
Enrique Iglesias
Estopa
Extremoduro
Farruko
Feid
Fernando Costa
Fito & Fitipaldis
Fito Páez
Frost
Funzo & Baby Loud
Gera MX
Gloria Estefan
Gloria Trevi
Grupo Frontera
Grupo Firme
Guitarricadelafuente
Hard GZ
Hombres G
India Martínez
Jarabe de Palo
J Balvin
JC Reyes
Jhayco
José José
José Luis Perales
Juanes
Juan Gabriel
Juan Luis Guerra
Julieta Venegas
Julio Iglesias
Karol G
Kase.O
Kaze
Khea
La Oreja de Van Gogh
La Pantera
La Quinta Estación
La Zowi
Leiva
L-Gante
Lit Killah
Lola Índigo
Los Angeles Azules
Lucho RK
Luis Fonsi
Luis Miguel
Lunay
Macaco
Mala Rodríguez
Maluma
Maná
Manuel Carrasco
Manuel Turizo
Marc Anthony
Maria Becerra
Marina Reche
Mecano
Melendi
Miguel Bosé
Miki Núñez
Miss Caffeina
Mora
Morad
Myke Towers
Nach
Natalia Lafourcade
Nathy Peluso
Natos y Waor
Natti Natasha
Neo Pistea
Nicki Nicole
Nicky Jam
Ñengo Flow
Omar Montes
Ozuna
Pablo Alborán
Pablo López
Paulo Londra
Peso Pluma
Plan B
Polima Westcoast
Prince Royce
Ptazeta
Quevedo
Rauw Alejandro
Recycled J
Reik
Rels B
Residente
Ricardo Arjona
Ricky Martin
Rigoberta Bandini
Romeo Santos
Rosalía
RVFV
Saiko
Sebastián Yatra
Sech
Selena
SFDK
Shakira
Sin Bandera
Soda Stereo
Soge Culebra
Taburete
Tainy
Tiago PZK
TINI
Toteking
Trueno
Vanesa Martín
Vetusta Morla
Vicco
Villano Antillano
Wisin
Wisin & Yandel
Wos
Yandel
Young Miko
YSY A
Yung Beef
Zion & Lennox
Arcángel
Anuel AA
Calle 13
Canserbero
Ivy Queen
Kaydy Cain
Ovy On The Drums
Tito Double P
Bejo
Cano
C.R.O
De La Ghetto
Adele
Akon
Alanis Morissette
Alicia Keys
Amy Winehouse
Anne-Marie
Ariana Grande
Ava Max
Avril Lavigne
Backstreet Boys
Bastille
Bebe Rexha
Beyoncé
Billie Eilish
Britney Spears
Bruno Mars
Camila Cabello
Cardi B
Carly Rae Jepsen
Charlie Puth
Charli XCX
Cher
Christina Aguilera
Clean Bandit
Coldplay
Conan Gray
Daft Punk
David Guetta
Demi Lovato
Doja Cat
Dua Lipa
Ed Sheeran
Ellie Goulding
Elton John
Elvis Presley
Fifth Harmony
Flo Rida
Foster the People
George Ezra
George Michael
Gwen Stefani
Hailee Steinfeld
Halsey
Harry Styles
Imagine Dragons
James Arthur
James Blunt
Janet Jackson
Jennifer Lopez
Jessie J
John Legend
Jonas Brothers
Justin Bieber
Justin Timberlake
Katy Perry
Kelly Clarkson
Khalid
Kygo
Kylie Minogue
Lady Gaga
Lana Del Rey
Lauv
Lewis Capaldi
Lizzo
LMFAO
Lorde
Madonna
Maroon 5
Marshmello
Martin Garrix
Miley Cyrus
NSYNC
Olivia Rodrigo
One Direction
OneRepublic
P!nk
Paramore
Paul McCartney
Pharrell Williams
Pitbull
Post Malone
Prince
Rihanna
Rita Ora
Robyn
Sabrina Carpenter
Sam Smith
Selena Gomez
Shawn Mendes
Sia
Spice Girls
Stevie Wonder
Swedish House Mafia
SZA
Taylor Swift
The Chainsmokers
The Killers
The Weeknd
Tiësto
Tove Lo
Twenty One Pilots
Usher
Whitney Houston
Zara Larsson
Zayn
Zedd
Adam Levine
Billie Holiday
Chris Brown
Ciara
Destiny's Child
Diana Ross
Dolly Parton
Fergie
Jennifer Hudson
Jessie Reyez
Joji
Julia Michaels
Kehlani
Latto
Lil Nas X
Mabel
Mariah Carey
Mark Ronson
Mary J. Blige
Megan Thee Stallion
Michael Bublé
Michael Jackson
Niall Horan
Norah Jones
Peggy Gou
Sara Bareilles
Shania Twain
Sophie Ellis-Bextor
Steve Lacy
Tems
Tones and I
Tyler, the Creator
Will Smith
Years & Years
2 Chainz
2 Pac
21 Savage
50 Cent
6ix9ine
A$AP Rocky
Aaliyah
Big Sean
Black Eyed Peas
Burna Boy
Busta Rhymes
Central Cee
Chance the Rapper
Childish Gambino
Dave
DJ Khaled
Drake
Eminem
Frank Ocean
French Montana
Future
G-Eazy
Gucci Mane
Ice Cube
Ice Spice
Iggy Azalea
J. Cole
Jack Harlow
Jay-Z
Kanye West
Kendrick Lamar
Kid Cudi
Lil Baby
Lil Peep
Lil Uzi Vert
Lil Wayne
Machine Gun Kelly
Metro Boomin
N.W.A
Nicki Minaj
Offset
OutKast
Playboi Carti
Polo G
Pop Smoke
Rae Sremmurd
Run-DMC
Skepta
Snoop Dogg
Stormzy
T-Pain
The Notorious B.I.G.
Timbaland
Travis Scott
Wiz Khalifa
Wu-Tang Clan
XXXTentacion
Ye
Young Thug
Baby Keem
Jorja Smith
Kali Uchis
Rema
Solange
Ashanti
Missy Elliott
Nelly
Sean Paul
Trey Songz
AC/DC
Aerosmith
Arctic Monkeys
Avenged Sevenfold
Black Sabbath
Blink-182
Blur
Bon Jovi
Bruce Springsteen
Cage the Elephant
Creed
The Cure
Depeche Mode
Dire Straits
Disturbed
Eagles
Evanescence
Fall Out Boy
Fleetwood Mac
Foo Fighters
Franz Ferdinand
Green Day
Guns N' Roses
INXS
Iron Maiden
Kings of Leon
KISS
Korn
Led Zeppelin
Linkin Park
Limp Bizkit
Metallica
Muse
My Chemical Romance
Nirvana
No Doubt
Oasis
Panic! At The Disco
Pearl Jam
Pink Floyd
Pixies
Queen
Radiohead
Red Hot Chili Peppers
R.E.M.
Simple Plan
Slipknot
Snow Patrol
Sum 41
System of a Down
Tame Impala
The 1975
The Beach Boys
The Beatles
The Black Keys
The Clash
The Doors
The Lumineers
The Neighbourhood
The Police
The Prodigy
The Rolling Stones
The Script
The Smiths
The Strokes
The Who
The xx
U2
Van Halen
Bring Me the Horizon
Deftones
Florence + the Machine
Gorillaz
Hozier
LCD Soundsystem
Mumford & Sons
Of Monsters and Men
Portishead
Pulp
Sex Pistols
Talking Heads
The Verve
Vance Joy
Arcade Fire
Bloc Party
Blondie
Bon Iver
Chvrches
Death Cab for Cutie
Foreigner
Grimes
Jamie xx
Massive Attack
MGMT
Morrissey
Motörhead
Soft Cell
Wet Leg
Yeah Yeah Yeahs
Afrojack
Alan Walker
Alesso
Armin van Buuren
Avicii
Axwell
Calvin Harris
Charlotte de Witte
Deadmau5
Diplo
Disclosure
DJ Snake
Fatboy Slim
Fred again..
Galantis
Gesaffelstein
Jean-Michel Jarre
Kaytranada
Kraftwerk
Major Lazer
Skrillex
Steve Aoki
Fisher
John Summit
Meduza
Purple Disco Machine
Rüfüs Du Sol
Anyma
Eric Prydz
Above & Beyond
ABBA
Andrea Bocelli
Aretha Franklin
Barry White
Billy Joel
Billy Idol
Bob Dylan
Bob Marley
Bonnie Tyler
Bryan Adams
Celine Dion
Chuck Berry
Cliff Richard
David Bowie
Doris Day
Earth, Wind & Fire
Eric Clapton
Enya
Eurythmics
Frank Sinatra
Freddie Mercury
Gloria Gaynor
Iggy Pop
Jimi Hendrix
Johnny Cash
Lionel Richie
Luciano Pavarotti
Nat King Cole
Nina Simone
Paul Anka
Paul Simon
Phil Collins
Ray Charles
Rod Stewart
Roy Orbison
Simon & Garfunkel
Stevie Nicks
Tina Turner
Tom Petty
Toto
Van Morrison
Bee Gees
Chicago
Genesis
The Corrs
Simply Red
Scorpions
Wham!
a-ha
Duran Duran
New Order
Pet Shop Boys
Erasure
Culture Club
Human League
Tears for Fears
Simple Minds
Alphaville
Modern Talking
Boney M.
Village People
Donna Summer
Héctor Lavoe
Willie Colón
Rubén Blades
Gilberto Santa Rosa
Aventura
Elvis Crespo
Gente de Zona
Orishas
Buena Vista Social Club
Compay Segundo
Ibrahim Ferrer
Omara Portuondo
Tito Puente
Carlos Santana
Santana
Café Tacvba
Molotov
Zoé
Mon Laferte
Carla Morrison
Ximena Sariñana
Jesse & Joy
Ha*Ash
Camila
Río Roma
CNCO
Thalía
Paulina Rubio
Cristian Castro
Alejandro Fernández
Vicente Fernández
Rocío Dúrcal
Raphael
Camilo Sesto
Nino Bravo
Alaska y Dinarama
Fangoria
Los Secretos
Radio Futura
Nacha Pop
Duncan Dhu
El Último de la Fila
Amaral
Joan Manuel Serrat
Joaquín Sabina
Belén Aguilera
Chiara Oliver
Pol Granch
Marlon
Naiara
Paul Thin
Juanjo Bona
Martin Urrutia
BTS
Blackpink
Stray Kids
TWICE
NewJeans
IVE
aespa
SEVENTEEN
EXO
NCT 127
TXT
ITZY
(G)I-DLE
LE SSERAFIM
ATEEZ
ENHYPEN
Jung Kook
Jimin
Jennie
Lisa
Rosé
Jisoo
IU
PSY
Bigbang
Red Velvet
Mamamoo
Angèle
Aya Nakamura
Booba
Damso
GIMS
Gazo
Jul
Ninho
Niska
PNL
SCH
Stromae
Indochine
Jean-Jacques Goldman
Johnny Hallyday
Charles Aznavour
Édith Piaf
Serge Gainsbourg
Mylène Farmer
Christine and the Queens
Orelsan
Bigflo & Oli
Soprano
MC Solaar
IAM
Måneskin
Mahmood
Laura Pausini
Eros Ramazzotti
Tiziano Ferro
Marco Mengoni
Elodie
Annalisa
Ultimo
Fedez
J-Ax
Salmo
Sfera Ebbasta
Ghali
Lazza
Blanco
Irama
Achille Lauro
Geolier
Madame
Francesca Michielin
Emma Marrone
Vasco Rossi
Ligabue
Zucchero
Jovanotti
Mina
Adriano Celentano
Raffaella Carrà
Pinguini Tattici Nucleari
The Kolors
Caparezza
Negramaro
Subsonica
Cesare Cremonini
Diodato
Ermal Meta
Francesco Gabbani
Elisa
Giorgia
Noemi
Arisa
Levante
Rose Villain
Rkomi
Tedua
Shiva
Thasup
Guè
Marracash
Emis Killa
Gemitaiz
MadMan
Izi
Paky
Rhove
Baby Gang
Rondodasosa
Tananai
3 Doors Down
5 Seconds of Summer
24kGoldn
Aqua
Asaf Avidan
AURORA
B.o.B
Beabadoobee
Ben Howard
Blackbear
Boygenius
Capital Cities
Chris Cornell
Chris Stapleton
Christina Perri
Craig David
Davido
Deep Purple
Don Toliver
Electric Light Orchestra
Fabolous
Faye Webster
First Aid Kit
FKA twigs
Flume
Foals
Fontaines D.C.
Four Tops
Foxy Brown
France Gall
Frankie Goes to Hollywood
Free
Gary Numan
Gavin DeGraw
Ghost
Girl in Red
Glass Animals
Goldfrapp
Goo Goo Dolls
Good Charlotte
Gotye
Grace Jones
Gracie Abrams
Grandmaster Flash
Grouplove
Haim
Halestorm
Hall & Oates
Hanson
Hayley Williams
Heart
Hilary Duff
Hole
Hoobastank
Hot Chip
Hurts
Icona Pop
Idina Menzel
Imogen Heap
Incubus
Isaac Hayes
Jamiroquai
Jane's Addiction
Jason Derulo
Jason Mraz
Jerry Lee Lewis
Jethro Tull
Joan Baez
Joan Jett
Joe Cocker
Joe Jonas
Joey Badass
John Mayer
Joni Mitchell
Joy Division
Judas Priest
Jungle
Kane Brown
Kate Bush
Keane
Kenny Chesney
Kesha
Kero Kero Bonito
Kim Wilde
King Crimson
Klaxons
Koffee
Kungs
Labrinth
Leon Bridges
Leonard Cohen
Lifehouse
Lily Allen
Little Mix
Live
LL Cool J
Local Natives
Logic
London Grammar
Louis Tomlinson
Ludacris
M83
Mac DeMarco
Mac Miller
Manic Street Preachers
Matchbox Twenty
Men at Work
Michelle Branch
Mick Jagger
Mika
Muddy Waters
Nathaniel Rateliff
Nena
New Order
Nick Cave
Nico & Vinz
Norah
O.A.R.
Of Monsters and Men
Paul Simon
Pete Doherty
Pet Shop Boys
Pritam
Quavo
Rae Sremmurd
Ray LaMontagne
Roxette
Ruth B.
Sampha
Sara Bareilles
Scorpions
Sean Kingston
Seal
Shaggy
Sheryl Crow
Simple Minds
Sinéad O'Connor
Smash Mouth
Snow Patrol
Soft Cell
Soundgarden
Spice Girls
Sting
Stone Temple Pilots
Styx
Sublime
Sugar Ray
Supertramp
Survivor
Take That
Tears for Fears
Tedeschi Trucks Band
The Cardigans
The Chemical Brothers
The Cranberries
The Fray
The Hives
The Jackson 5
The Kooks
The Offspring
The Pretty Reckless
The Pussycat Dolls
The Raconteurs
The Rasmus
The Wanted
The White Stripes
The Wombats
Thin Lizzy
Third Eye Blind
Tim McGraw
Tinie Tempah
TLC
Tom Odell
Tool
Tori Amos
Train
Tricky
Twisted Sister
Ugly Kid Joe
Uncle Kracker
Underworld
Vampire Weekend
Vanessa Carlton
Weezer
Weird Al Yankovic
Wilco
Willow
Within Temptation
Wolfgang Gartner
Wyclef Jean
X Ambassadors
Yazoo
Yes
Yung Lean
Yusuf / Cat Stevens
ZZ Top
30 Seconds to Mars
A Perfect Circle
Air
Alizée
All Saints
Aloe Blacc
Alt-J
Amenazzy
Aminé
Anitta
Arizona Zervas
Asake
Astrud Gilberto
Awolnation
Banks
Basshunter
Bauhaus
Beck
Belle and Sebastian
Benny Blanco
Benson Boone
Biffy Clyro
Bigflo & Oli
Bill Withers
Billy Ocean
Björk
Blood Orange
Boards of Canada
Bob Seger
Boyz II Men
Brian Eno
Broken Bells
Buffy Sainte-Marie
Bush
Café Tacuba
Camarón de la Isla
Camela
Can
Canned Heat
Capital Bra
Caribou
Carly Simon
Carole King
Cat Power
Cat Stevens
Celeste
Champions
Charlotte Gainsbourg
Cheap Trick
The Chemical Brothers
Chet Baker
Chet Faker
Chic
Chicane
Chlöe
Chromeo
Chumbawamba
Cigarettes After Sex
Clairo
Clay Aiken
Clipping
Cocteau Twins
Colbie Caillat
Cold War Kids
Cole Swindell
Common
Concrete Blonde
Connie Francis
Corinne Bailey Rae
Counting Crows
Cowboy Junkies
Crash Test Dummies
Crazy Town
Cream
Creedence Clearwater Revival
Cro
Crowded House
Crystal Castles
Crystal Fighters
Cutting Crew
Cyndi Lauper
D'Angelo
Damian Marley
Dan + Shay
Dan Deacon
Daniel Balavoine
Daniel Caesar
Danielle Bradbery
Danny Ocean
Danzel
Darius Rucker
Dashboard Confessional
Daughter
Dave Brubeck
Dave Matthews Band
David Byrne
David Gray
David Lee Roth
Dayglow
De La Soul
Dead Can Dance
Dead Kennedys
Death Grips
Debbie Harry
Deep Forest
Def Leppard
Del Amitri
Demarco Flamenco
Denzel Curry
Deorro
Derek and the Dominos
Descendents
Devo
Dexys Midnight Runners
Dido
Die Antwoord
Die Toten Hosen
Digitalism
Dimitri Vegas & Like Mike
Dinah Washington
Dionne Warwick
Dispatch
Dizzee Rascal
DJ Shadow
DMX
Don Henley
Don McLean
Donovan
Doobie Brothers
Dr. Dre
Dr. John
DragonForce
Dream Theater
Drowning Pool
Dubstar
Duke Ellington
Duncan Laurence
Dusty Springfield
Eagle-Eye Cherry
Eagles of Death Metal
Echo & the Bunnymen
Eddie Money
Eddie Vedder
Editors
Edward Sharpe and the Magnetic Zeros
Eels
Eiffel 65
Elbow
Electronic
Emeli Sandé
Emerson, Lake & Palmer
Empire of the Sun
Eraserheads
Erykah Badu
Escape the Fate
Etta James
Europe
Eva Cassidy
Everclear
Everlast
Everything But The Girl
Example
Faith Hill
Faith No More
Faithless
Falling in Reverse
Family of the Year
Far East Movement
Fastball
Father John Misty
Fats Domino
Fear Factory
Feeder
Feist
Fever Ray
Fidlar
Filter
Fine Young Cannibals
Finger Eleven
Fiona Apple
Firehouse
Fishbone
Fitz and the Tantrums
Five Finger Death Punch
Flame
Fleet Foxes
Flyleaf
Focus
Foghat
Four Non Blondes
France Gall
Frankie Valli
Fratellis
Fuel
Gabry Ponte
Garbage
Gary Barlow
Gavin Rossdale
Ghostface Killah
Gina G
Gin Blossoms
Gipsy Kings
Gladys Knight
Glee Cast
Godsmack
Govi
Grace VanderWaal
Graham Coxon
Grand Funk Railroad
Groove Armada
Guano Apes
Guided by Voices
GusGus
GZA
H.E.R.
Happy Mondays
Hard-Fi
Harvey Danger
Hawkwind
Hayley Kiyoko
Heaven 17
Heavy D
Helloween
Helmet
Herb Alpert
Herman's Hermits
Héroes del Silencio
Hiatus Kaiyote
Honeybunch
Hootie & the Blowfish
Hooverphonic
Hot Chocolate
Hudson Mohawke
Hüsker Dü
I Prevail
IAMX
Ian Brown
Ian Dury
Icehouse
Icona Pop
Ida Maria
Iglu & Hartly
Ike & Tina Turner
Imogen Heap
Israel Kamakawiwo'ole
Ivan Cornejo
Jack Johnson
Jackson 5
Jacques Brel
James Blake
James Brown
James Morrison
Jamie Cullum
Jane's Addiction
Jawbreaker
Jeremy Zucker
Jerry Lee Lewis
Jesus and Mary Chain
Jethro Tull
Jimmy Buffett
Jimmy Eat World
Joan Armatrading
Joe Strummer
John Lee Hooker
John Mellencamp
Johnny Hallyday
Joni Mitchell
José Feliciano
Josh Groban
Journey
Juanes
Judas Priest
Juice WRLD
Julian Casablancas
Jungle
Justice
Kaiser Chiefs
Kane Brown
Katie Melua
Keane
Kenny Loggins
Kenny Rogers
Kevin Abstract
Kiesza
Killing Joke
Kim Carnes
Kim Petras
King Gizzard & the Lizard Wizard
Kings of Convenience
Koffee
Kraftwerk
Kris Kristofferson
Kungs
Labrinth
Ladytron
Lana Del Rey
Larkin Poe
Lasse Lindh
Laura Marling
Lauv
LCD Soundsystem
Lenny Kravitz
Leo Sayer
Leon Bridges
Leonard Cohen
Lifehouse
Lily Allen
Linkin Park
Lisa Loeb
Little Big Town
Little Mix
Live
LL Cool J
Local Natives
Logic
London Grammar
Lorde
Los Lobos
Louis Armstrong
Louis Tomlinson
Luciano Ligabue
Ludacris
Luis Alberto Spinetta
M.I.A.
M83
Mac DeMarco
Mac Miller
Machine Gun Kelly
Magic!
Major Lazer
Manic Street Preachers
Marc Cohn
Maroon 5
Matchbox Twenty
Maxwell
MC Hammer
MC Solaar
Meat Loaf
Megadeth
Men at Work
Metric
MGMT
Michael Bolton
Michelle Branch
Mick Jagger
Mika
Miles Davis
Missy Elliott
Moby
Modest Mouse
Moloko
Morrissey
Motley Crue
Muddy Waters
Mumford & Sons
Muse
N.E.R.D
Nada Surf
Nancy Sinatra
Natalie Imbruglia
Natalie Merchant
Nathaniel Rateliff
Nelly Furtado
Nena
Neon Trees
New Order
Nick Cave & the Bad Seeds
Nick Drake
Nickelback
Nico
Nico & Vinz
Nightwish
Nine Inch Nails
No Doubt
Norah Jones
NSYNC
O.A.R.
Oasis
Of Monsters and Men
Offspring
OK Go
OneRepublic
Opeth
Orchestral Manoeuvres in the Dark
Otis Redding
OutKast
Owl City
P!nk
PNL
Pablo Alborán
Panic! At The Disco
Paramore
Passenger
Pat Benatar
Patti Smith
Paul Anka
Paul McCartney
Paul Simon
Paul Weller
Pearl Jam
Peggy Lee
Pennywise
Pet Shop Boys
Peter Gabriel
Peter Tosh
Pharrell Williams
Phil Collins
Phoenix
Pink Floyd
Pitbull
Pixies
PJ Harvey
Placebo
Plain White T's
Plastic Bertrand
Playboi Carti
Poco
Poison
Police
Portishead
Post Malone
Pretenders
Prince
Public Enemy
Pulp
Pussy Riot
Queens of the Stone Age
Queen
R.E.M.
Radiohead
Rage Against the Machine
Ramones
Rancid
Ray Charles
Ray LaMontagne
Real Estate
Red Hot Chili Peppers
Regina Spektor
REM
Rema
Rihanna
Rilo Kiley
Rob Zombie
Robbie Williams
Robert Plant
Robyn
Rod Stewart
Rolling Stones
Romeo Santos
Roxy Music
Roy Orbison
Run-DMC
Rush
Sade
Salt-N-Pepa
Sam Cooke
Sam Smith
Santana
Sarah McLachlan
Scorpions
Seal
Sean Paul
Selena Gomez
Sex Pistols
Scorpions
Shakira
Shania Twain
Shawn Mendes
Sheryl Crow
Sia
Simon & Garfunkel
Simple Minds
Simple Plan
Simply Red
Sinéad O'Connor
Siouxsie and the Banshees
Sister Sledge
Sixpence None the Richer
Ska-P
Skid Row
Skrillex
Slayer
Sleeper
Sleater-Kinney
Slipknot
Slowdive
Smash Mouth
Smashing Pumpkins
Snoop Dogg
Snow Patrol
Soft Cell
Sonic Youth
Sonique
Soundgarden
Spandau Ballet
Sparks
Spice Girls
Spiritualized
Spoon
Squeeze
St. Vincent
Stereophonics
Steve Winwood
Stevie Nicks
Stevie Wonder
Sting
Stone Roses
Stone Temple Pilots
Stormzy
Stromae
Styx
Sublime
Suede
Sugar Ray
Sum 41
Supergrass
Supertramp
Survivor
Swedish House Mafia
System of a Down
SZA
T. Rex
T-Pain
Take That
Talk Talk
Talking Heads
Tame Impala
Tears for Fears
Teddy Swims
Tems
Tenacious D
Texas
The 1975
The Animals
The B-52's
The Band
The Beach Boys
The Beatles
The Black Crowes
The Black Keys
The Blues Brothers
The Cardigans
The Chainsmokers
The Chemical Brothers
The Clash
The Corrs
The Cranberries
The Cure
The Doors
The Flaming Lips
The Fray
The Hives
The Human League
The Jacksons
The Jam
The Killers
The Kinks
The Kooks
The Libertines
The Lumineers
The Magnetic Fields
The National
The Neighbourhood
The Notorious B.I.G.
The Offspring
The Pogues
The Police
The Pretenders
The Pretty Reckless
The Prodigy
The Pussycat Dolls
The Raconteurs
The Ramones
The Rasmus
The Rolling Stones
The Script
The Shadows
The Smashing Pumpkins
The Smiths
The Specials
The Strokes
The Supremes
The Temptations
The Verve
The Voidz
The Wanted
The Waterboys
The White Stripes
The Who
The Wombats
The xx
The Zombies
Thin Lizzy
Third Eye Blind
Thompson Twins
Tiësto
Tiffany
Tim McGraw
Tina Turner
Tinie Tempah
TLC
Tom Jones
Tom Odell
Tom Petty
Tom Waits
Tones and I
Toni Braxton
Tool
Tori Amos
Toto
Tove Lo
Tracy Chapman
Train
Travis
Travis Scott
Tricky
Twenty One Pilots
Twisted Sister
Two Door Cinema Club
U2
UB40
Ugly Kid Joe
Uncle Kracker
Underworld
Usher
Vampire Weekend
Van Halen
Van Morrison
Vance Joy
Vanessa Carlton
Velvet Underground
Verve
Village People
Weezer
Weird Al Yankovic
Wet Leg
Wham!
White Stripes
Whitney Houston
Wilco
Willow
Within Temptation
Wiz Khalifa
Wu-Tang Clan
Wyclef Jean
X Ambassadors
XXXTentacion
Yazoo
Yeah Yeah Yeahs
Years & Years
Yes
Young Thug
Yung Lean
Yusuf
Zara Larsson
Zayn
Zedd
ZZ Top
Zoé
Ñengo Flow
`.split(/\n+/);

const bad = new Set([
  'The',
  'Pink',
  'Champions',
  'Flame',
  'Norah',
  'Yusuf',
  'REM',
  'Verve',
  'Police',
  'Rolling Stones',
  'Offspring',
]);

const list = [
  ...new Set(
    artists
      .map((a) => a.trim())
      .filter((a) => a.length >= 2 && !bad.has(a)),
  ),
].sort((a, b) => a.localeCompare(b, 'es'));

const out = path.join(root, 'scripts/singer-suggest-extra.json');
fs.writeFileSync(out, `${JSON.stringify(list, null, 2)}\n`);
console.log(`wrote ${list.length} extras -> ${out}`);
