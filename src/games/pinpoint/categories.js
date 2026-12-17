// Pinpoint categories.
//
// Each entry is:
//   c  the category name shown when the round ends
//   w  five clue words, ordered vaguest first — the first clue should fit many
//      categories, the last should give the game away
//   a  accepted answer keywords; a guess matches if it contains any of them,
//      so "types of cloud", "clouds" and "cloud" all count
//   d  difficulty 1-5, assigned by hand
//
// This is the one game whose difficulty is editorial rather than measured: no
// solver can tell you how obvious "Pomelo → Yuzu → Lime" is. Add categories
// freely; tools/check-categories.mjs checks the shape and prints the spread.

export const CATEGORIES = [
  // ---- 1: gentle ------------------------------------------------------
  { c: 'Colours', w: ['Teal', 'Magenta', 'Purple', 'Yellow', 'Blue'], a: ['colour', 'color'], d: 1 },
  { c: 'Days of the week', w: ['Thursday', 'Tuesday', 'Saturday', 'Monday', 'Friday'], a: ['day', 'week'], d: 1 },
  { c: 'Farm animals', w: ['Goose', 'Goat', 'Pig', 'Sheep', 'Cow'], a: ['farm', 'livestock'], d: 1 },
  { c: 'Fruits', w: ['Guava', 'Papaya', 'Mango', 'Banana', 'Apple'], a: ['fruit'], d: 1 },
  { c: 'Months', w: ['August', 'March', 'October', 'June', 'January'], a: ['month'], d: 1 },
  { c: 'Body parts', w: ['Spleen', 'Elbow', 'Shoulder', 'Knee', 'Hand'], a: ['body', 'anatomy', 'organ'], d: 1 },
  { c: 'Pets', w: ['Ferret', 'Hamster', 'Rabbit', 'Cat', 'Dog'], a: ['pet'], d: 1 },
  { c: 'Vegetables', w: ['Kohlrabi', 'Leek', 'Spinach', 'Carrot', 'Potato'], a: ['vegetable', 'veggie'], d: 1 },
  { c: 'Weather', w: ['Hail', 'Drizzle', 'Thunder', 'Snow', 'Rain'], a: ['weather', 'forecast'], d: 1 },
  { c: 'Shapes', w: ['Rhombus', 'Hexagon', 'Triangle', 'Square', 'Circle'], a: ['shape', 'geometry'], d: 1 },
  { c: 'Sports', w: ['Kabaddi', 'Hockey', 'Tennis', 'Football', 'Cricket'], a: ['sport', 'game'], d: 1 },
  { c: 'Breakfast foods', w: ['Congee', 'Porridge', 'Pancake', 'Cereal', 'Toast'], a: ['breakfast'], d: 1 },
  { c: 'Musical instruments', w: ['Oboe', 'Harp', 'Flute', 'Drums', 'Guitar'], a: ['instrument', 'music'], d: 1 },
  { c: 'Modes of transport', w: ['Tram', 'Ferry', 'Bicycle', 'Train', 'Car'], a: ['transport', 'travel', 'vehicle'], d: 1 },
  { c: 'Seasons', w: ['Monsoon', 'Autumn', 'Spring', 'Winter', 'Summer'], a: ['season'], d: 1 },

  // ---- 2: easy --------------------------------------------------------
  { c: 'Planets', w: ['Neptune', 'Venus', 'Jupiter', 'Mars', 'Saturn'], a: ['planet', 'solar system'], d: 2 },
  { c: 'Oceans', w: ['Southern', 'Arctic', 'Indian', 'Atlantic', 'Pacific'], a: ['ocean', 'sea'], d: 2 },
  { c: 'Chess pieces', w: ['Rook', 'Bishop', 'Knight', 'Pawn', 'Queen'], a: ['chess'], d: 2 },
  { c: 'Card suits and cards', w: ['Clubs', 'Spades', 'Diamonds', 'Hearts', 'Joker'], a: ['card', 'deck', 'suit'], d: 2 },
  { c: 'Spices', w: ['Asafoetida', 'Cardamom', 'Turmeric', 'Cinnamon', 'Pepper'], a: ['spice', 'masala', 'seasoning'], d: 2 },
  { c: 'Big cats', w: ['Caracal', 'Cheetah', 'Leopard', 'Jaguar', 'Tiger'], a: ['cat', 'feline'], d: 2 },
  { c: 'Programming languages', w: ['Rust', 'Ruby', 'Java', 'Python', 'JavaScript'], a: ['programming', 'coding', 'language'], d: 2 },
  { c: 'Social media apps', w: ['Threads', 'Snapchat', 'LinkedIn', 'Instagram', 'Facebook'], a: ['social', 'app', 'network'], d: 2 },
  { c: 'Board games', w: ['Carrom', 'Ludo', 'Scrabble', 'Chess', 'Monopoly'], a: ['board game', 'game'], d: 2 },
  { c: 'Types of bread', w: ['Focaccia', 'Naan', 'Baguette', 'Pita', 'Sourdough'], a: ['bread'], d: 2 },
  { c: 'Continents', w: ['Oceania', 'Antarctica', 'Europe', 'Africa', 'Asia'], a: ['continent'], d: 2 },
  { c: 'Hot drinks', w: ['Chicory', 'Cocoa', 'Chai', 'Coffee', 'Tea'], a: ['drink', 'beverage', 'hot'], d: 2 },
  { c: 'Dog breeds', w: ['Shiba', 'Dachshund', 'Beagle', 'Poodle', 'Labrador'], a: ['dog', 'breed'], d: 2 },
  { c: 'Kitchen utensils', w: ['Colander', 'Whisk', 'Ladle', 'Spatula', 'Spoon'], a: ['utensil', 'kitchen', 'cutlery'], d: 2 },
  { c: 'Trees', w: ['Banyan', 'Birch', 'Willow', 'Maple', 'Oak'], a: ['tree'], d: 2 },

  // ---- 3: medium ------------------------------------------------------
  { c: 'Greek letters', w: ['Xi', 'Psi', 'Sigma', 'Delta', 'Alpha'], a: ['greek', 'letter', 'alphabet'], d: 3 },
  { c: 'Shades of blue', w: ['Cerulean', 'Indigo', 'Cobalt', 'Navy', 'Sky'], a: ['blue', 'shade'], d: 3 },
  { c: 'Citrus fruits', w: ['Pomelo', 'Yuzu', 'Kumquat', 'Lime', 'Orange'], a: ['citrus'], d: 3 },
  { c: 'Keyboard keys', w: ['Escape', 'Tab', 'Shift', 'Enter', 'Space'], a: ['key', 'keyboard'], d: 3 },
  { c: 'Units of time', w: ['Fortnight', 'Decade', 'Century', 'Hour', 'Minute'], a: ['time', 'unit', 'duration'], d: 3 },
  { c: 'Pasta shapes', w: ['Orzo', 'Farfalle', 'Penne', 'Fusilli', 'Spaghetti'], a: ['pasta', 'noodle'], d: 3 },
  { c: 'Types of cloud', w: ['Cirrus', 'Nimbus', 'Stratus', 'Cumulus', 'Thunder'], a: ['cloud'], d: 3 },
  { c: 'Currencies', w: ['Won', 'Peso', 'Yen', 'Euro', 'Rupee'], a: ['currency', 'money'], d: 3 },
  { c: 'Martial arts', w: ['Krav Maga', 'Aikido', 'Taekwondo', 'Judo', 'Karate'], a: ['martial', 'fighting'], d: 3 },
  { c: 'Precious stones', w: ['Topaz', 'Opal', 'Emerald', 'Ruby', 'Diamond'], a: ['stone', 'gem', 'jewel'], d: 3 },
  { c: 'Indian states', w: ['Tripura', 'Odisha', 'Kerala', 'Punjab', 'Gujarat'], a: ['india', 'state'], d: 3 },
  { c: 'Types of pepper', w: ['Scotch Bonnet', 'Habanero', 'Jalapeno', 'Cayenne', 'Bell'], a: ['pepper', 'chilli', 'chili'], d: 3 },
  { c: 'Things with keys', w: ['Cipher', 'Map', 'Piano', 'Keyboard', 'Lock'], a: ['key'], d: 3 },
  { c: 'Card games', w: ['Rummy', 'Bridge', 'Solitaire', 'Blackjack', 'Poker'], a: ['card game', 'card'], d: 3 },
  { c: 'Famous bridges', w: ['Rialto', 'Tower', 'Brooklyn', 'Golden Gate', 'London'], a: ['bridge'], d: 3 },
  { c: 'Nuts', w: ['Macadamia', 'Pistachio', 'Cashew', 'Almond', 'Peanut'], a: ['nut'], d: 3 },

  // ---- 4: hard --------------------------------------------------------
  { c: 'Things that can be "black"', w: ['Box', 'Hole', 'Market', 'Belt', 'Board'], a: ['black'], d: 4 },
  { c: 'Things that can precede "light"', w: ['Twi', 'Spot', 'Flash', 'Moon', 'Day'], a: ['light'], d: 4 },
  { c: 'Palindromes', w: ['Rotator', 'Kayak', 'Level', 'Radar', 'Racecar'], a: ['palindrome'], d: 4 },
  { c: 'Words with silent letters', w: ['Gnome', 'Knight', 'Psalm', 'Thumb', 'Island'], a: ['silent'], d: 4 },
  { c: 'Fictional detectives', w: ['Dupin', 'Marple', 'Poirot', 'Holmes', 'Columbo'], a: ['detective', 'sleuth'], d: 4 },
  { c: 'Things measured in carats', w: ['Topaz', 'Sapphire', 'Emerald', 'Gold', 'Diamond'], a: ['carat', 'karat'], d: 4 },
  { c: 'Anagrams of body parts', w: ['Pile', 'Rae', 'Snih', 'Secht', 'Dahn'], a: ['anagram', 'body'], d: 4 },
  { c: 'Things that come in pairs', w: ['Chopsticks', 'Cufflinks', 'Scissors', 'Socks', 'Shoes'], a: ['pair', 'two'], d: 4 },
  { c: 'Types of knot', w: ['Sheepshank', 'Clove Hitch', 'Bowline', 'Reef', 'Granny'], a: ['knot'], d: 4 },
  { c: 'Collective nouns for birds', w: ['Murmuration', 'Parliament', 'Murder', 'Gaggle', 'Flock'], a: ['collective', 'bird', 'group'], d: 4 },
  { c: 'Things with a "spine"', w: ['Cactus', 'Hedgehog', 'Mountain', 'Book', 'Back'], a: ['spine'], d: 4 },
  { c: 'Shades of red', w: ['Vermilion', 'Carmine', 'Crimson', 'Scarlet', 'Maroon'], a: ['red', 'shade'], d: 4 },
  { c: 'Words that are their own opposite', w: ['Cleave', 'Sanction', 'Dust', 'Oversight', 'Left'], a: ['opposite', 'contronym', 'auto-antonym', 'antonym'], d: 4 },
  { c: 'Units of pressure', w: ['Torr', 'Pascal', 'Atmosphere', 'Psi', 'Bar'], a: ['pressure', 'unit'], d: 4 },
  { c: 'Things that can be "broken"', w: ['Promise', 'Record', 'Silence', 'Heart', 'Bone'], a: ['broken', 'break'], d: 4 },

  // ---- 5: fiendish ----------------------------------------------------
  { c: 'Things with "eyes" that cannot see', w: ['Needle', 'Storm', 'Potato', 'Hurricane', 'Peacock'], a: ['eye'], d: 5 },
  { c: 'Things that can be "pitched"', w: ['Tent', 'Fork', 'Voice', 'Ball', 'Idea'], a: ['pitch'], d: 5 },
  { c: 'Homophones of letters', w: ['Cue', 'Why', 'Sea', 'Bee', 'You'], a: ['letter', 'homophone', 'alphabet'], d: 5 },
  { c: 'Things with "teeth" but no mouth', w: ['Gear', 'Zip', 'Saw', 'Comb', 'Key'], a: ['teeth', 'tooth'], d: 5 },
  { c: 'Words containing hidden animals', w: ['Carpet', 'Scowl', 'Brat', 'Crabby', 'Shearing'], a: ['hidden animal', 'animal', 'hidden'], d: 5 },
  { c: 'Things that have "hands"', w: ['Deck of cards', 'Banana', 'Clock', 'Watch', 'Poker player'], a: ['hand'], d: 5 },
  { c: 'Things that can be "run"', w: ['Nose', 'Errand', 'Business', 'Water', 'Race'], a: ['run'], d: 5 },
  { c: 'Words that sound like numbers', w: ['Ate', 'Wun', 'Too', 'For', 'Sicks'], a: ['number', 'homophone', 'sound'], d: 5 },
  { c: 'Things with "legs" that cannot walk', w: ['Journey', 'Triangle', 'Table', 'Chair', 'Trousers'], a: ['leg'], d: 5 },
  { c: 'Things that can be "caught"', w: ['Eye', 'Breath', 'Cold', 'Fish', 'Ball'], a: ['caught', 'catch'], d: 5 },
  { c: 'Words with all five vowels', w: ['Eunoia', 'Sequoia', 'Facetious', 'Education', 'Dialogue'], a: ['vowel'], d: 5 },
  { c: 'Things that can be "struck"', w: ['Camp', 'Bargain', 'Chord', 'Gold', 'Match'], a: ['struck', 'strike'], d: 5 },
  { c: 'Things with a "crown"', w: ['Molar', 'Road', 'Hat', 'Tree', 'King'], a: ['crown'], d: 5 },
  { c: 'Things that can be "flat"', w: ['Note', 'Battery', 'Tyre', 'Earth', 'Surface'], a: ['flat'], d: 5 },
  { c: 'Things that can be "sharp"', w: ['Suit', 'Note', 'Turn', 'Mind', 'Knife'], a: ['sharp'], d: 5 },
]
