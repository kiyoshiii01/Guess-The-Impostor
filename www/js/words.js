// Built-in word packs. Line format:  word | similar word | Filipino word | Filipino similar
// (Filipino parts are optional; when missing the English text is used in Filipino mode.)
var WORD_PACKS = (function () {
  function P(id, icon, en, tl, text) {
    var words = text.trim().split('\n').map(function (l, i) {
      var p = l.split('|').map(function (x) { return x.trim(); });
      return { id: id + ':' + i, en: p[0], sim: p[1], tl: p[2] || '', simTl: p[3] || '' };
    });
    return { id: id, icon: icon, name: { en: en, tl: tl }, words: words, builtin: true };
  }
  return [
P('food', '🍔', 'Food & Drinks', 'Pagkain at Inumin', `
Apple|Pear|Mansanas|Peras
Banana|Plantain|Saging|Saba
Mango|Papaya|Mangga|Papaya
Pineapple|Melon|Pinya|Melon
Watermelon|Cantaloupe|Pakwan|Melon
Grapes|Cherries|Ubas|Seresa
Orange|Tangerine|Dalandan|Mandarina
Strawberry|Raspberry
Coconut|Pineapple|Niyog|Pinya
Rice|Porridge|Kanin|Lugaw
Bread|Toast|Tinapay|Tostadong tinapay
Egg|Omelette|Itlog|Omelette
Cheese|Butter|Keso|Mantikilya
Milk|Yogurt|Gatas|Yogurt
Coffee|Tea|Kape|Tsaa
Chocolate|Candy|Tsokolate|Kendi
Ice cream|Frozen yogurt|Sorbetes|Frozen yogurt
Cake|Cupcake|Keyk|Cupcake
Cookie|Biscuit|Cookie|Biskwit
Donut|Bagel
Pizza|Calzone
Burger|Sandwich
Hot dog|Sausage|Hotdog|Longganisa
French fries|Potato chips|French fries|Patatas chips
Spaghetti|Macaroni
Fried chicken|Chicken nuggets|Pritong manok|Chicken nuggets
Sushi|Sashimi
Ramen|Udon
Tacos|Burrito
Salad|Coleslaw
Soup|Broth|Sopas|Sabaw
Pancake|Waffle
Popcorn|Corn chips
Peanut|Almond|Mani|Almendras
Carrot|Radish|Karot|Labanos
Tomato|Red pepper|Kamatis|Pulang sili
Potato|Sweet potato|Patatas|Kamote
Onion|Garlic|Sibuyas|Bawang
Corn|Wheat|Mais|Trigo
Orange juice|Lemonade|Orange juice|Limonada
Soda|Sparkling water|Softdrinks|Sparkling water
Milk tea|Iced tea
Smoothie|Milkshake
Honey|Syrup|Pulot|Syrup
Lemon|Lime|Lemon|Dayap
Avocado|Cucumber|Abokado|Pipino
Mushroom|Eggplant|Kabute|Talong
`),
P('filfood', '🍛', 'Filipino Food', 'Pagkaing Pinoy', `
Adobo|Afritada
Sinigang|Tinola
Tinola|Nilaga
Nilaga|Bulalo
Bulalo|Nilaga
Kare-kare|Kaldereta
Kaldereta|Mechado
Mechado|Afritada
Afritada|Menudo
Menudo|Pochero
Lechon|Lechon kawali
Lechon kawali|Crispy pata
Crispy pata|Lechon kawali
Sisig|Bopis
Bopis|Dinuguan
Dinuguan|Papaitan
Pancit canton|Pancit bihon
Pancit bihon|Sotanghon
Palabok|Pancit malabon
Lumpia|Turon
Turon|Banana cue
Banana cue|Camote cue
Halo-halo|Mais con yelo
Mais con yelo|Halo-halo
Leche flan|Crema de fruta
Bibingka|Puto
Puto|Kutsinta
Kutsinta|Puto
Suman|Biko
Biko|Sapin-sapin
Taho|Sago't gulaman
Sago't gulaman|Buko juice
Balut|Penoy
Tapsilog|Tosilog
Tosilog|Longsilog
Longganisa|Tocino
Tocino|Tapa
Tapa|Tocino
Daing na bangus|Tuyo
Tuyo|Dried danggit
Pinakbet|Dinengdeng
Laing|Bicol express
Bicol express|Laing
Lugaw|Arroz caldo
Arroz caldo|Goto
Siopao|Siomai
Siomai|Kikiam
Fishball|Kikiam
Kwek-kwek|Tokneneng
Isaw|Betamax
Chicharon|Chicharon bulaklak
Ube halaya|Ube cake
`),
P('animals', '🐶', 'Animals', 'Mga Hayop', `
Dog|Wolf|Aso|Lobo
Cat|Tiger|Pusa|Tigre
Cow|Buffalo|Baka|Kalabaw
Carabao|Cow|Kalabaw|Baka
Pig|Boar|Baboy|Baboy-ramo
Goat|Sheep|Kambing|Tupa
Horse|Donkey|Kabayo|Asno
Chicken|Duck|Manok|Itik
Duck|Goose|Itik|Gansa
Rabbit|Hare|Kuneho|Liebre
Elephant|Rhinoceros|Elepante|Rinoseros
Lion|Tiger|Leon|Tigre
Tiger|Leopard|Tigre|Leopardo
Monkey|Gorilla|Unggoy|Gorilya
Giraffe|Camel|Dyirap|Kamelyo
Zebra|Horse|Sebra|Kabayo
Bear|Panda|Oso|Panda
Panda|Koala
Dolphin|Shark|Lumba-lumba|Pating
Shark|Whale|Pating|Balyena
Whale|Dolphin|Balyena|Lumba-lumba
Crocodile|Alligator|Buwaya|Aligator
Snake|Lizard|Ahas|Butiki
Frog|Toad|Palaka
Turtle|Tortoise|Pagong
Butterfly|Moth|Paruparo|Gamu-gamo
Bee|Wasp|Bubuyog|Putakti
Ant|Termite|Langgam|Anay
Spider|Scorpion|Gagamba|Alakdan
Mosquito|Fly|Lamok|Langaw
Cockroach|Beetle|Ipis|Salagubang
Eagle|Hawk|Agila|Lawin
Parrot|Cockatoo|Loro|Kakatua
Owl|Bat|Kuwago|Paniki
Penguin|Seagull
Fish|Eel|Isda|Igat
Octopus|Squid|Pugita|Pusit
Crab|Lobster|Alimango|Lobster
Shrimp|Prawn|Hipon|Sugpo
Deer|Antelope|Usa|Antilope
Kangaroo|Wallaby
Fox|Wolf|Soro|Lobo
Mouse|Rat|Daga|Daga
Squirrel|Chipmunk|Ardilya|Chipmunk
Hippopotamus|Rhinoceros|Hipopotamo|Rinoseros
Pigeon|Crow|Kalapati|Uwak
Tarsier|Lemur
Tamaraw|Carabao|Tamaraw|Kalabaw
Gecko|Lizard|Tuko|Butiki
Camel|Llama|Kamelyo|Llama
`),
P('places', '🏝️', 'Places', 'Mga Lugar', `
School|University|Paaralan|Unibersidad
Hospital|Clinic|Ospital|Klinika
Church|Chapel|Simbahan|Kapilya
Market|Supermarket|Palengke|Supermarket
Mall|Department store
Beach|Lake|Dalampasigan|Lawa
Mountain|Hill|Bundok|Burol
Park|Garden|Parke|Hardin
Airport|Bus terminal|Paliparan|Terminal ng bus
Library|Bookstore|Aklatan|Bookstore
Museum|Gallery|Museo|Galeriya
Zoo|Aquarium|Zoo|Akwaryum
Cinema|Theater|Sinehan|Teatro
Restaurant|Cafe|Restawran|Cafe
Bakery|Pastry shop|Panaderya|Pastelerya
Gym|Swimming pool|Gym|Pool
Swimming pool|Beach|Swimming pool|Dalampasigan
Police station|Fire station|Estasyon ng pulis|Estasyon ng bumbero
Post office|Bank|Post office|Bangko
Bank|Pawnshop|Bangko|Sanglaan
Pharmacy|Hospital|Botika|Ospital
Hotel|Resort
Farm|Ranch|Bukid|Rantso
Island|Peninsula|Pulo|Tangway
Desert|Savanna|Disyerto|Sabana
Forest|Jungle|Kagubatan|Gubat
Volcano|Mountain|Bulkan|Bundok
Waterfall|River|Talon|Ilog
Cave|Tunnel|Kuweba|Tunel
Bridge|Overpass|Tulay|Overpass
Stadium|Arena|Istadyum|Arena
Playground|Park|Palaruan|Parke
Barbershop|Salon|Barberya|Salon
Gas station|Car wash|Gasolinahan|Carwash
Laundry shop|Dry cleaner|Laundry shop|Dry cleaner
Basketball court|Tennis court
Plaza|Park|Plasa|Parke
Cemetery|Church|Sementeryo|Simbahan
Prison|Police station|Bilangguan|Estasyon ng pulis
Castle|Palace|Kastilyo|Palasyo
Lighthouse|Tower|Parola|Tore
Rice field|Farm|Palayan|Bukid
Fish pond|Lake|Palaisdaan|Lawa
Karaoke bar|Nightclub
Amusement park|Carnival|Amusement park|Karnabal
Camping site|Picnic area|Kampo|Pasyalan
`),
P('ph', '🇵🇭', 'Philippines', 'Pilipinas', `
Manila|Cebu
Cebu|Davao
Davao|Cagayan de Oro
Baguio|Tagaytay
Tagaytay|Baguio
Boracay|Palawan
Palawan|Siargao
Siargao|Boracay
Bohol|Dumaguete
Chocolate Hills|Banaue Rice Terraces
Banaue Rice Terraces|Chocolate Hills
Mayon Volcano|Taal Volcano
Taal Volcano|Mayon Volcano
Intramuros|Vigan
Vigan|Intramuros
Rizal Park|Burnham Park
Jose Rizal|Andres Bonifacio
Andres Bonifacio|Emilio Aguinaldo
Lapu-Lapu|Magellan
Magellan|Lapu-Lapu
Jeepney|Tricycle|Dyip|Traysikel
Tricycle|Pedicab|Traysikel|Padyak
Barong Tagalog|Filipiniana
Filipiniana|Barong Tagalog
Sampaguita|Ilang-ilang
Narra|Molave
Philippine eagle|Tarsier|Agilang Pilipino|Tarsier
Tarsier|Tamaraw
Tamaraw|Carabao|Tamaraw|Kalabaw
Bahay kubo|Bahay na bato
Bahay na bato|Bahay kubo
Tinikling|Cariñosa
Cariñosa|Tinikling
Pandesal|Ensaymada
Sari-sari store|Carinderia
Carinderia|Sari-sari store
Fiesta|Simbang Gabi
Simbang Gabi|Fiesta
Parol|Christmas tree|Parol|Krismas tri
Sinulog|Ati-Atihan
Ati-Atihan|Sinulog
Pahiyas|Panagbenga
Panagbenga|Pahiyas
Peso|Centavo|Piso|Sentimo
Tagalog|Cebuano
Cebuano|Ilocano
Ilocano|Kapampangan
Pagsanjan Falls|Maria Cristina Falls
Hundred Islands|Underground River
Underground River|Hundred Islands
EDSA|C5
Pasig River|Marikina River
`),
P('jobs', '👷', 'Jobs', 'Mga Trabaho', `
Doctor|Nurse|Doktor|Nars
Nurse|Midwife|Nars|Komadrona
Teacher|Professor|Guro|Propesor
Police officer|Security guard|Pulis|Guwardiya
Firefighter|Rescuer|Bumbero|Rescuer
Soldier|Marine|Sundalo|Marino
Pilot|Flight attendant|Piloto|Flight attendant
Driver|Conductor|Drayber|Konduktor
Cook|Baker|Kusinero|Panadero
Baker|Pastry chef|Panadero|Pastry chef
Waiter|Cashier|Weyter|Kahera
Farmer|Fisherman|Magsasaka|Mangingisda
Fisherman|Sailor|Mangingisda|Mandaragat
Carpenter|Mason|Karpintero|Mason
Plumber|Electrician|Tubero|Elektrisyan
Electrician|Mechanic|Elektrisyan|Mekaniko
Mechanic|Technician|Mekaniko|Teknisyan
Engineer|Architect|Inhinyero|Arkitekto
Architect|Interior designer|Arkitekto|Interior designer
Lawyer|Judge|Abogado|Hukom
Judge|Prosecutor|Hukom|Piskal
Dentist|Doctor|Dentista|Doktor
Pharmacist|Chemist|Parmasyutiko|Kimiko
Singer|Dancer|Mang-aawit|Mananayaw
Actor|Comedian|Aktor|Komedyante
Painter|Sculptor|Pintor|Eskultor
Photographer|Videographer|Litratista|Videographer
Programmer|Web designer
Journalist|Editor|Mamamahayag|Editor
Barber|Hairdresser|Barbero|Estilista
Tailor|Seamstress|Sastre|Mananahi
Janitor|Housekeeper|Janitor|Kasambahay
Vendor|Peddler|Tindero|Naglalako
Barista|Bartender
Athlete|Coach|Atleta|Coach
Scientist|Researcher|Siyentipiko|Mananaliksik
Astronaut|Pilot|Astronaut|Piloto
Veterinarian|Zookeeper|Beterinaryo|Tagapag-alaga ng zoo
Cashier|Bagger|Kahera|Bagger
Delivery rider|Courier
Call center agent|Customer service
Mayor|Governor|Alkalde|Gobernador
President|Vice president|Pangulo|Pangalawang pangulo
Priest|Pastor|Pari|Pastor
Nanny|Babysitter|Yaya|Babysitter
Chef|Cook|Chef|Kusinero
YouTuber|Streamer
`),
P('sports', '🏀', 'Sports', 'Palakasan', `
Basketball|Volleyball|Basketbol|Volleyball
Volleyball|Beach volleyball
Football|Futsal|Futbol|Futsal
Tennis|Badminton
Badminton|Table tennis|Badminton|Ping-pong
Table tennis|Squash|Ping-pong|Squash
Swimming|Diving|Paglangoy|Pagsisid
Running|Jogging|Pagtakbo|Jogging
Boxing|Wrestling|Boksing|Wrestling
Wrestling|Judo
Karate|Taekwondo
Taekwondo|Judo
Judo|Aikido
Arnis|Eskrima
Sipa|Takraw
Sepak takraw|Sipa
Baseball|Softball
Softball|Cricket
Golf|Mini golf
Cycling|Mountain biking|Pagbibisikleta|Mountain biking
Skateboarding|Roller skating
Surfing|Windsurfing
Skiing|Snowboarding
Gymnastics|Cheerleading
Archery|Shooting
Weightlifting|Powerlifting
Rugby|American football
Hockey|Lacrosse
Bowling|Billiards|Boling|Bilyar
Billiards|Snooker|Bilyar|Snooker
Darts|Archery
Chess|Checkers|Ahedres|Dama
Dodgeball|Kickball
Patintero|Tumbang preso
Tumbang preso|Patintero
Luksong tinik|Luksong baka
Piko|Luksong tinik
Tug of war|Arm wrestling
Marathon|Triathlon
Triathlon|Marathon
Rowing|Dragon boat|Pagsasagwan|Dragon boat
Dragon boat|Kayaking
Kayaking|Canoeing
Fencing|Kendo
Horse racing|Rodeo
Pickleball|Tennis
Ultimate frisbee|Disc golf
`),
P('movies', '🎬', 'Movies & Shows', 'Pelikula at Palabas', `
Titanic|Pearl Harbor
Avatar|Dune
Frozen|Moana
Moana|Tangled
Tangled|Frozen
The Lion King|Bambi
Toy Story|Cars
Finding Nemo|Finding Dory
Shrek|Kung Fu Panda
Kung Fu Panda|Madagascar
Spider-Man|Batman
Batman|Superman
Superman|Iron Man
Iron Man|Captain America
Avengers|Justice League
Harry Potter|Percy Jackson
Lord of the Rings|The Hobbit
Star Wars|Star Trek
Jurassic Park|King Kong
Jaws|The Meg
Despicable Me|Minions
Cinderella|Snow White
Snow White|Sleeping Beauty
Aladdin|The Jungle Book
Beauty and the Beast|Cinderella
Hunger Games|Divergent
Twilight|Vampire Diaries
Squid Game|Alice in Borderland
Money Heist|Prison Break
Stranger Things|Dark
Friends|How I Met Your Mother
The Office|Parks and Recreation
Game of Thrones|House of the Dragon
Breaking Bad|Better Call Saul
Naruto|Bleach
One Piece|Dragon Ball
Dragon Ball|Naruto
Doraemon|Shin-chan
Pokemon|Digimon
SpongeBob|Fairly OddParents
Tom and Jerry|Looney Tunes
Mickey Mouse|Donald Duck
Barbie|Bratz
Ang Probinsyano|Batang Quiapo
Batang Quiapo|Ang Probinsyano
Darna|Wonder Woman
Encantadia|Mulawin
It's Showtime|Eat Bulaga
Home Alone|Problem Child
Mr. Bean|Charlie Chaplin
Fast and Furious|Need for Speed
Mission Impossible|James Bond
Transformers|Power Rangers
`),
P('gadgets', '📱', 'Gadgets', 'Gadgets', `
Smartphone|Tablet|Cellphone|Tablet
Tablet|Laptop
Laptop|Desktop computer|Laptop|Desktop
Smartwatch|Fitness band
Headphones|Earbuds
Earbuds|Headphones
Bluetooth speaker|Soundbar
Power bank|Charger
Charger|Power bank
USB cable|HDMI cable
Flash drive|Memory card
Hard drive|SSD
Keyboard|Mouse
Mouse|Trackpad
Monitor|Television
Television|Projector|Telebisyon|Projector
Remote control|Game controller
Game controller|Joystick
Camera|Camcorder
Drone|Remote control helicopter
Webcam|Phone camera
Microphone|Headset
Printer|Scanner
Router|Modem
Modem|Router
Selfie stick|Tripod
Tripod|Monopod
VR headset|3D glasses
E-reader|Tablet
Calculator|Abacus
Flashlight|Lantern|Flashlight|Lampara
Electric fan|Air conditioner|Bentilador|Aircon
Air conditioner|Electric fan|Aircon|Bentilador
Rice cooker|Pressure cooker
Microwave oven|Toaster oven
Toaster|Sandwich maker
Blender|Food processor
Refrigerator|Freezer|Ref|Freezer
Washing machine|Dryer
Vacuum cleaner|Robot vacuum
Hair dryer|Hair straightener|Hair dryer|Plantsa ng buhok
Electric kettle|Coffee maker
Smart speaker|Bluetooth speaker
GPS|Compass
Walkie-talkie|Radio
Radio|Walkie-talkie
Gaming console|Handheld console
Extension cord|Power strip|Extension|Power strip
`),
P('house', '🏠', 'Household Items', 'Gamit sa Bahay', `
Chair|Stool|Upuan|Bangko
Table|Desk|Mesa|Desk
Bed|Sofa|Kama|Sopa
Sofa|Armchair|Sopa|Armchair
Pillow|Cushion|Unan|Cushion
Blanket|Bedsheet|Kumot|Kobre-kama
Mattress|Sleeping mat|Kutson|Banig
Mirror|Window|Salamin|Bintana
Window|Door|Bintana|Pinto
Door|Gate|Pinto|Gate
Curtain|Blinds|Kurtina|Blinds
Lamp|Light bulb|Lampara|Bumbilya
Light bulb|Candle|Bumbilya|Kandila
Candle|Incense|Kandila|Insenso
Clock|Watch|Orasan|Relo
Broom|Dustpan|Walis|Pandakot
Dustpan|Mop|Pandakot|Mop
Mop|Broom|Mop|Walis
Bucket|Basin|Balde|Palanggana
Basin|Bucket|Palanggana|Balde
Towel|Washcloth|Tuwalya|Bimpo
Soap|Shampoo|Sabon|Shampoo
Toothbrush|Comb|Sipilyo|Suklay
Toothpaste|Mouthwash
Comb|Hairbrush|Suklay|Hairbrush
Plate|Bowl|Plato|Mangkok
Bowl|Cup|Mangkok|Tasa
Cup|Mug|Tasa|Mug
Glass|Cup|Baso|Tasa
Spoon|Fork|Kutsara|Tinidor
Fork|Knife|Tinidor|Kutsilyo
Knife|Scissors|Kutsilyo|Gunting
Scissors|Cutter|Gunting|Cutter
Pot|Frying pan|Kaldero|Kawali
Frying pan|Wok|Kawali|Wok
Ladle|Spatula|Sandok|Spatula
Chopping board|Tray|Tadtaran|Bandeha
Pitcher|Jug|Pitsel|Jag
Trash can|Recycling bin|Basurahan|Recycling bin
Umbrella|Raincoat|Payong|Kapote
Key|Padlock|Susi|Kandado
Padlock|Chain|Kandado|Kadena
Hanger|Clothespin|Hanger|Sipit
Clothes iron|Steamer|Plantsa|Steamer
Bookshelf|Cabinet|Estante|Aparador
Cabinet|Drawer|Kabinet|Drawer
`),
P('school', '🎒', 'School', 'Paaralan', `
Pencil|Pen|Lapis|Bolpen
Pen|Marker|Bolpen|Marker
Notebook|Pad paper|Kuwaderno|Pad paper
Backpack|Tote bag
Eraser|Correction tape|Pambura|Correction tape
Ruler|Protractor
Protractor|Compass|Protraktor|Compass
Glue|Tape|Pandikit|Tape
Crayons|Colored pencils|Krayola|Colored pencils
Colored pencils|Watercolors
Textbook|Workbook|Aklat|Workbook
Dictionary|Encyclopedia|Diksiyonaryo|Ensiklopedya
Globe|World map|Globo|Mapa
Whiteboard|Blackboard|Whiteboard|Pisara
Chalk|Marker|Tisa|Marker
Armchair desk|Chair|Upuan|Silya
Locker|Cabinet
Uniform|PE uniform|Uniporme|PE uniform
ID card|Library card
Report card|Certificate|Report card|Sertipiko
Diploma|Certificate|Diploma|Sertipiko
Toga|Graduation cap|Toga|Birete
Quiz|Exam|Pagsusulit|Eksamen
Exam|Project|Eksamen|Proyekto
Homework|Assignment|Takdang-aralin|Gawain
Recess|Lunch break
Canteen|Cafeteria|Kantina|Kapeteria
Flag ceremony|Assembly
Principal|Dean|Punong-guro|Dekano
Classroom|Laboratory|Silid-aralan|Laboratoryo
Laboratory|Library|Laboratoryo|Aklatan
Science|Math|Agham|Matematika
Math|Algebra|Matematika|Aligebra
Filipino|English
History|Geography|Kasaysayan|Heograpiya
Geography|History|Heograpiya|Kasaysayan
Music class|Art class|Musika|Sining
Art class|Music class|Sining|Musika
PE|Sports day
Field trip|Camping
Group project|Reporting|Group project|Pag-uulat
Thesis|Research paper|Tesis|Research paper
Enrollment|Registration|Enrollment|Rehistrasyon
Scholarship|Grant|Iskolarship|Grant
School bell|Doorbell|Kampana|Doorbell
Stapler|Paper clip
Paper clip|Push pin
Highlighter|Marker
`),
P('clothes', '👕', 'Clothes', 'Damit', `
T-shirt|Polo shirt|T-shirt|Polo
Polo shirt|Blouse|Polo|Blusa
Blouse|Tank top|Blusa|Sando
Jeans|Leggings|Maong|Leggings
Shorts|Jogging pants
Skirt|Dress|Palda|Bestida
Dress|Gown|Bestida|Gown
Gown|Dress|Gown|Bestida
Jacket|Hoodie
Hoodie|Sweater
Sweater|Cardigan
Coat|Blazer
Raincoat|Poncho|Kapote|Poncho
Suit|Uniform
Barong Tagalog|Suit|Barong|Suit
Pajamas|Nightgown|Pantulog|Daster
Underwear|Boxers|Panloob|Boxers
Socks|Stockings|Medyas|Stockings
Shoes|Sneakers|Sapatos|Rubber shoes
Sneakers|Running shoes|Rubber shoes|Running shoes
Sandals|Slippers|Sandalyas|Tsinelas
Slippers|Flip-flops|Tsinelas|Flip-flops
Boots|Rain boots|Bota|Botang pang-ulan
High heels|Wedges
Cap|Hat|Cap|Sumbrero
Hat|Bucket hat|Sumbrero|Bucket hat
Scarf|Shawl|Bupanda|Alampay
Gloves|Mittens|Guwantes|Mittens
Belt|Suspenders|Sinturon|Suspenders
Necktie|Bow tie|Kurbata|Bow tie
Watch|Bracelet|Relo|Pulseras
Necklace|Pendant|Kuwintas|Pendant
Earrings|Ring|Hikaw|Singsing
Ring|Bracelet|Singsing|Pulseras
Glasses|Sunglasses|Salamin|Sunglasses
Handbag|Wallet
Wallet|Coin purse|Pitaka|Coin purse
Apron|Lab coat|Apron|Lab gown
Swimsuit|Rash guard|Panlangoy|Rash guard
Vest|Jacket
Overalls|Jumpsuit
Pants|Shorts|Pantalon|Shorts
Face mask|Face shield|Maskara|Face shield
Tank top|Crop top|Sando|Crop top
`),
P('nature', '🌿', 'Nature', 'Kalikasan', `
Sun|Moon|Araw|Buwan
Moon|Star|Buwan|Bituin
Star|Planet|Bituin|Planeta
Cloud|Fog|Ulap|Hamog
Rain|Drizzle|Ulan|Ambon
Thunder|Lightning|Kulog|Kidlat
Lightning|Thunder|Kidlat|Kulog
Rainbow|Aurora|Bahaghari|Aurora
Typhoon|Hurricane|Bagyo|Buhawi
Earthquake|Landslide|Lindol|Pagguho
Flood|Tsunami|Baha|Tsunami
Volcano|Geyser|Bulkan|Geyser
Mountain|Hill|Bundok|Burol
River|Stream|Ilog|Sapa
Lake|Pond|Lawa|Pond
Ocean|Sea|Karagatan|Dagat
Sea|Bay|Dagat|Look
Beach|Shore|Dalampasigan|Baybayin
Wave|Tide|Alon|Tubig
Waterfall|Rapids|Talon|Agos
Island|Reef|Pulo|Bahura
Coral reef|Seaweed|Bahura|Damong-dagat
Forest|Rainforest|Kagubatan|Rainforest
Tree|Bush|Puno|Palumpong
Palm tree|Coconut tree|Palma|Puno ng niyog
Bamboo|Sugarcane|Kawayan|Tubo
Flower|Leaf|Bulaklak|Dahon
Rose|Tulip|Rosas|Tulip
Sunflower|Daisy
Grass|Weed|Damo|Ligaw na damo
Moss|Mushroom|Lumot|Kabute
Rock|Pebble|Bato|Graba
Sand|Soil|Buhangin|Lupa
Mud|Clay|Putik|Luwad
Ice|Snow|Yelo|Niyebe
Snow|Hail|Niyebe|Graniso
Fire|Smoke|Apoy|Usok
Wind|Breeze|Hangin|Simoy
Desert|Canyon|Disyerto|Bangin
Cave|Cliff|Kuweba|Talampas
Meadow|Field|Parang|Bukid
Sunrise|Sunset|Pagsikat ng araw|Paglubog ng araw
Sunset|Sunrise|Paglubog ng araw|Pagsikat ng araw
Galaxy|Milky Way
Comet|Meteor|Kometa|Bulalakaw
Firefly|Dragonfly|Alitaptap|Tutubi
`),
P('transport', '🚌', 'Transport', 'Sasakyan', `
Car|Van|Kotse|Van
Jeepney|Tricycle|Dyip|Traysikel
Tricycle|Motorcycle|Traysikel|Motorsiklo
Motorcycle|Scooter|Motorsiklo|Iskuter
Bicycle|Scooter|Bisikleta|Iskuter
Bus|Jeepney|Bus|Dyip
Train|Tram|Tren|Tram
MRT|LRT
LRT|MRT
Taxi|Grab car|Taksi|Grab
Pedicab|Tricycle|Padyak|Traysikel
Truck|Pickup|Trak|Pickup
Pickup truck|SUV
Ambulance|Fire truck|Ambulansya|Trak ng bumbero
Fire truck|Ambulance|Trak ng bumbero|Ambulansya
Helicopter|Airplane|Helikopter|Eroplano
Airplane|Jet|Eroplano|Jet
Hot air balloon|Parachute
Parachute|Paraglider
Rocket|Space shuttle
Ship|Cruise ship|Barko|Cruise ship
Ferry|Cargo ship|Lantsa|Barkong kargamento
Boat|Canoe|Bangka|Kano
Canoe|Kayak|Kano|Kayak
Speedboat|Jet ski
Yacht|Sailboat|Yate|Layag
Submarine|Submersible
Skateboard|Rollerblades
Roller skates|Ice skates
Wheelchair|Stroller
Kalesa|Horse cart|Kalesa|Karitela
Cable car|Escalator
Elevator|Escalator
Escalator|Elevator
Tractor|Bulldozer|Traktora|Buldoser
Bulldozer|Excavator|Buldoser|Ekskabeytor
Forklift|Crane
Garbage truck|Dump truck|Trak ng basura|Dump truck
Hoverboard|Segway
Tuk-tuk|Rickshaw
Habal-habal|Angkas
Angkas|Habal-habal
Police car|Taxi|Patrol|Taksi
`),
P('hobbies', '🎨', 'Hobbies', 'Libangan', `
Reading|Writing|Pagbabasa|Pagsusulat
Writing|Journaling|Pagsusulat|Pagja-journal
Drawing|Painting|Pagguhit|Pagpipinta
Painting|Sketching|Pagpipinta|Pagsketch
Singing|Karaoke|Pagkanta|Karaoke
Dancing|Aerobics|Pagsasayaw|Aerobics
Cooking|Baking|Pagluluto|Pagbe-bake
Baking|Cooking|Pagbe-bake|Pagluluto
Gardening|Planting|Paghahalaman|Pagtatanim
Fishing|Hunting|Pangingisda|Pangangaso
Hiking|Camping|Pag-hike|Camping
Camping|Hiking|Camping|Pag-hike
Photography|Videography
Video editing|Photo editing
Gaming|Mobile gaming
Board games|Card games|Board games|Baraha
Card games|Mahjong|Baraha|Mahjong
Mahjong|Dominoes
Puzzles|Crosswords|Puzzle|Crossword
Knitting|Crocheting|Pagniniting|Paggagantsilyo
Sewing|Embroidery|Pananahi|Pagbuburda
Pottery|Sculpting
Playing guitar|Playing ukulele|Paggigitara|Ukulele
Playing piano|Playing keyboard
Playing drums|Bongos
Vlogging|Streaming
Blogging|Vlogging
Coding|Web design
Collecting stamps|Collecting coins|Pangongolekta ng selyo|Pangongolekta ng barya
Collecting toys|Collecting cards
Bird watching|Stargazing
Stargazing|Bird watching
Traveling|Road trip|Paglalakbay|Road trip
Shopping|Window shopping
Thrifting|Garage sale|Ukay-ukay|Garage sale
Calligraphy|Lettering
Origami|Paper crafts
Scrapbooking|Journaling
Woodworking|DIY crafts
Magic tricks|Juggling
Yoga|Meditation
Zumba|Gym workout
Volunteering|Charity work
Binge-watching|Watching movies
Podcasts|Listening to music
`),
P('brands', '🏷️', 'Brands', 'Mga Brand', `
Jollibee|McDonald's
McDonald's|Burger King
Burger King|Wendy's
KFC|Popeyes
Chowking|Mang Inasal
Mang Inasal|Andok's
Greenwich|Shakey's
Shakey's|Pizza Hut
Pizza Hut|Domino's
Starbucks|Coffee Bean
Dunkin'|Krispy Kreme
Krispy Kreme|Dunkin'
7-Eleven|Ministop
Ministop|7-Eleven
SM|Robinsons
Robinsons|Ayala
Nike|Adidas
Adidas|Puma
Puma|Reebok
Converse|Vans
Vans|Converse
Apple|Samsung
Samsung|Huawei
Xiaomi|Oppo
Oppo|Vivo
Google|Bing
Facebook|Instagram
Instagram|Snapchat
TikTok|Snapchat
YouTube|Vimeo
Netflix|Disney+
Spotify|Apple Music
Grab|Angkas
GCash|Maya
Maya|GCash
Globe|Smart
Smart|Globe
PLDT|Converge
Coca-Cola|Pepsi
Pepsi|Royal
Sprite|7Up
Milo|Ovaltine
Nescafe|Great Taste
Lucky Me|Payless
Colgate|Close-up
Safeguard|Dove
Head & Shoulders|Clear
Toyota|Honda
Honda|Suzuki
Mitsubishi|Nissan
Lego|Mega Bloks
Nintendo|Sega
PlayStation|Xbox
Xbox|PlayStation
Lays|Pringles
Oishi|Chippy
Chippy|Piattos
Piattos|Nova
`)
  ];
})();
if (typeof module !== 'undefined') module.exports = WORD_PACKS;
