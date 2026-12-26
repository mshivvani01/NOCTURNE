import type { LyricsLanguageClass } from '../services/lyrics/languageDetector';

export interface EvalSample500 {
  id: string;
  split: 'dev' | 'eval';
  category: string;
  expected: LyricsLanguageClass;
  text: string;
}

export const EVAL_DATASET_500: readonly EvalSample500[] = [
  {
    "id": "en-0",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Walking through the rain when the city falls asleep\n[00:10.00] Running from the shadows like a whisper in the wind"
  },
  {
    "id": "en-1",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Walking through the rain before we lose our way\n[00:10.00] Singing on the rooftop even though the road is long"
  },
  {
    "id": "en-2",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Walking through the rain and I never felt so free\n[00:10.00] Dreaming by the harbor till the stars begin to fade"
  },
  {
    "id": "en-3",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Walking through the rain till the stars begin to fade\n[00:10.00] Looking through the window with your hand inside of mine"
  },
  {
    "id": "en-4",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Walking through the rain when nobody else is around\n[00:10.00] Chasing every sunrise in the middle of July"
  },
  {
    "id": "en-5",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Walking through the rain in a world that never stops\n[00:10.00] Falling through the silence when nobody else is around"
  },
  {
    "id": "en-6",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Walking through the rain with a quiet kind of grace\n[00:10.00] Standing in the doorway as the river meets the sea"
  },
  {
    "id": "en-7",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Walking through the rain while the radio plays low\n[00:10.00] Listening to the thunder through the static and the noise"
  },
  {
    "id": "en-8",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Driving down the highway until the morning breaks\n[00:10.00] Singing on the rooftop till the stars begin to fade"
  },
  {
    "id": "en-9",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Driving down the highway underneath the silver sky\n[00:10.00] Dreaming by the harbor with your hand inside of mine"
  },
  {
    "id": "en-10",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Driving down the highway like a whisper in the wind\n[00:10.00] Looking through the window in the middle of July"
  },
  {
    "id": "en-11",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Driving down the highway with your hand inside of mine\n[00:10.00] Chasing every sunrise when nobody else is around"
  },
  {
    "id": "en-12",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Driving down the highway as the river meets the sea\n[00:10.00] Falling through the silence as the river meets the sea"
  },
  {
    "id": "en-13",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Driving down the highway when the city falls asleep\n[00:10.00] Standing in the doorway through the static and the noise"
  },
  {
    "id": "en-14",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Driving down the highway before we lose our way\n[00:10.00] Listening to the thunder in a world that never stops"
  },
  {
    "id": "en-15",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Driving down the highway and I never felt so free\n[00:10.00] Floating on the ocean when the city falls asleep"
  },
  {
    "id": "en-16",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dancing in the moonlight with a quiet kind of grace\n[00:10.00] Dreaming by the harbor in the middle of July"
  },
  {
    "id": "en-17",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dancing in the moonlight while the radio plays low\n[00:10.00] Looking through the window when nobody else is around"
  },
  {
    "id": "en-18",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dancing in the moonlight even though the road is long\n[00:10.00] Chasing every sunrise as the river meets the sea"
  },
  {
    "id": "en-19",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dancing in the moonlight in the middle of July\n[00:10.00] Falling through the silence through the static and the noise"
  },
  {
    "id": "en-20",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dancing in the moonlight through the static and the noise\n[00:10.00] Standing in the doorway in a world that never stops"
  },
  {
    "id": "en-21",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dancing in the moonlight until the morning breaks\n[00:10.00] Listening to the thunder when the city falls asleep"
  },
  {
    "id": "en-22",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dancing in the moonlight underneath the silver sky\n[00:10.00] Floating on the ocean until the morning breaks"
  },
  {
    "id": "en-23",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dancing in the moonlight like a whisper in the wind\n[00:10.00] Climbing up the hillside with a quiet kind of grace"
  },
  {
    "id": "en-24",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Waiting at the station before we lose our way\n[00:10.00] Looking through the window as the river meets the sea"
  },
  {
    "id": "en-25",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Waiting at the station and I never felt so free\n[00:10.00] Chasing every sunrise through the static and the noise"
  },
  {
    "id": "en-26",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Waiting at the station till the stars begin to fade\n[00:10.00] Falling through the silence in a world that never stops"
  },
  {
    "id": "en-27",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Waiting at the station when nobody else is around\n[00:10.00] Standing in the doorway when the city falls asleep"
  },
  {
    "id": "en-28",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Waiting at the station in a world that never stops\n[00:10.00] Listening to the thunder until the morning breaks"
  },
  {
    "id": "en-29",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Waiting at the station with a quiet kind of grace\n[00:10.00] Floating on the ocean with a quiet kind of grace"
  },
  {
    "id": "en-30",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Waiting at the station while the radio plays low\n[00:10.00] Climbing up the hillside before we lose our way"
  },
  {
    "id": "en-31",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Waiting at the station even though the road is long\n[00:10.00] Breathing in the midnight underneath the silver sky"
  },
  {
    "id": "en-32",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Watching all the streetlights underneath the silver sky\n[00:10.00] Chasing every sunrise in a world that never stops"
  },
  {
    "id": "en-33",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Watching all the streetlights like a whisper in the wind\n[00:10.00] Falling through the silence when the city falls asleep"
  },
  {
    "id": "en-34",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Watching all the streetlights with your hand inside of mine\n[00:10.00] Standing in the doorway until the morning breaks"
  },
  {
    "id": "en-35",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Watching all the streetlights as the river meets the sea\n[00:10.00] Listening to the thunder with a quiet kind of grace"
  },
  {
    "id": "en-36",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Watching all the streetlights when the city falls asleep\n[00:10.00] Floating on the ocean before we lose our way"
  },
  {
    "id": "en-37",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Watching all the streetlights before we lose our way\n[00:10.00] Climbing up the hillside underneath the silver sky"
  },
  {
    "id": "en-38",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Watching all the streetlights and I never felt so free\n[00:10.00] Breathing in the midnight while the radio plays low"
  },
  {
    "id": "en-39",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Watching all the streetlights till the stars begin to fade\n[00:10.00] Hiding from the winter and I never felt so free"
  },
  {
    "id": "en-40",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Running from the shadows while the radio plays low\n[00:10.00] Falling through the silence until the morning breaks"
  },
  {
    "id": "en-41",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Running from the shadows even though the road is long\n[00:10.00] Standing in the doorway with a quiet kind of grace"
  },
  {
    "id": "en-42",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Running from the shadows in the middle of July\n[00:10.00] Listening to the thunder before we lose our way"
  },
  {
    "id": "en-43",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Running from the shadows through the static and the noise\n[00:10.00] Floating on the ocean underneath the silver sky"
  },
  {
    "id": "en-44",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Running from the shadows until the morning breaks\n[00:10.00] Climbing up the hillside while the radio plays low"
  },
  {
    "id": "en-45",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Running from the shadows underneath the silver sky\n[00:10.00] Breathing in the midnight and I never felt so free"
  },
  {
    "id": "en-46",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Running from the shadows like a whisper in the wind\n[00:10.00] Hiding from the winter like a whisper in the wind"
  },
  {
    "id": "en-47",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Running from the shadows with your hand inside of mine\n[00:10.00] Searching for the answer even though the road is long"
  },
  {
    "id": "en-48",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Singing on the rooftop and I never felt so free\n[00:10.00] Standing in the doorway before we lose our way"
  },
  {
    "id": "en-49",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Singing on the rooftop till the stars begin to fade\n[00:10.00] Listening to the thunder underneath the silver sky"
  },
  {
    "id": "en-50",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Singing on the rooftop when nobody else is around\n[00:10.00] Floating on the ocean while the radio plays low"
  },
  {
    "id": "en-51",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Singing on the rooftop in a world that never stops\n[00:10.00] Climbing up the hillside and I never felt so free"
  },
  {
    "id": "en-52",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Singing on the rooftop with a quiet kind of grace\n[00:10.00] Breathing in the midnight like a whisper in the wind"
  },
  {
    "id": "en-53",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Singing on the rooftop while the radio plays low\n[00:10.00] Hiding from the winter even though the road is long"
  },
  {
    "id": "en-54",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Singing on the rooftop even though the road is long\n[00:10.00] Searching for the answer till the stars begin to fade"
  },
  {
    "id": "en-55",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Singing on the rooftop in the middle of July\n[00:10.00] Holding onto summer with your hand inside of mine"
  },
  {
    "id": "en-56",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dreaming by the harbor like a whisper in the wind\n[00:10.00] Listening to the thunder while the radio plays low"
  },
  {
    "id": "en-57",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dreaming by the harbor with your hand inside of mine\n[00:10.00] Floating on the ocean and I never felt so free"
  },
  {
    "id": "en-58",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dreaming by the harbor as the river meets the sea\n[00:10.00] Climbing up the hillside like a whisper in the wind"
  },
  {
    "id": "en-59",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dreaming by the harbor when the city falls asleep\n[00:10.00] Breathing in the midnight even though the road is long"
  },
  {
    "id": "en-60",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dreaming by the harbor before we lose our way\n[00:10.00] Hiding from the winter till the stars begin to fade"
  },
  {
    "id": "en-61",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dreaming by the harbor and I never felt so free\n[00:10.00] Searching for the answer with your hand inside of mine"
  },
  {
    "id": "en-62",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dreaming by the harbor till the stars begin to fade\n[00:10.00] Holding onto summer in the middle of July"
  },
  {
    "id": "en-63",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Dreaming by the harbor when nobody else is around\n[00:10.00] Counting every heartbeat when nobody else is around"
  },
  {
    "id": "en-64",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Looking through the window even though the road is long\n[00:10.00] Floating on the ocean like a whisper in the wind"
  },
  {
    "id": "en-65",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Looking through the window in the middle of July\n[00:10.00] Climbing up the hillside even though the road is long"
  },
  {
    "id": "en-66",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Looking through the window through the static and the noise\n[00:10.00] Breathing in the midnight till the stars begin to fade"
  },
  {
    "id": "en-67",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Looking through the window until the morning breaks\n[00:10.00] Hiding from the winter with your hand inside of mine"
  },
  {
    "id": "en-68",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Looking through the window underneath the silver sky\n[00:10.00] Searching for the answer in the middle of July"
  },
  {
    "id": "en-69",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Looking through the window like a whisper in the wind\n[00:10.00] Holding onto summer when nobody else is around"
  },
  {
    "id": "en-70",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Looking through the window with your hand inside of mine\n[00:10.00] Counting every heartbeat as the river meets the sea"
  },
  {
    "id": "en-71",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Looking through the window as the river meets the sea\n[00:10.00] Talking to the ceiling through the static and the noise"
  },
  {
    "id": "en-72",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Chasing every sunrise till the stars begin to fade\n[00:10.00] Climbing up the hillside till the stars begin to fade"
  },
  {
    "id": "en-73",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Chasing every sunrise when nobody else is around\n[00:10.00] Breathing in the midnight with your hand inside of mine"
  },
  {
    "id": "en-74",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Chasing every sunrise in a world that never stops\n[00:10.00] Hiding from the winter in the middle of July"
  },
  {
    "id": "en-75",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Chasing every sunrise with a quiet kind of grace\n[00:10.00] Searching for the answer when nobody else is around"
  },
  {
    "id": "en-76",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Chasing every sunrise while the radio plays low\n[00:10.00] Holding onto summer as the river meets the sea"
  },
  {
    "id": "en-77",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Chasing every sunrise even though the road is long\n[00:10.00] Counting every heartbeat through the static and the noise"
  },
  {
    "id": "en-78",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Chasing every sunrise in the middle of July\n[00:10.00] Talking to the ceiling in a world that never stops"
  },
  {
    "id": "en-79",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Chasing every sunrise through the static and the noise\n[00:10.00] Wandering the alley when the city falls asleep"
  },
  {
    "id": "en-80",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Falling through the silence with your hand inside of mine\n[00:10.00] Breathing in the midnight in the middle of July"
  },
  {
    "id": "en-81",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Falling through the silence as the river meets the sea\n[00:10.00] Hiding from the winter when nobody else is around"
  },
  {
    "id": "en-82",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Falling through the silence when the city falls asleep\n[00:10.00] Searching for the answer as the river meets the sea"
  },
  {
    "id": "en-83",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Falling through the silence before we lose our way\n[00:10.00] Holding onto summer through the static and the noise"
  },
  {
    "id": "en-84",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Falling through the silence and I never felt so free\n[00:10.00] Counting every heartbeat in a world that never stops"
  },
  {
    "id": "en-85",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Falling through the silence till the stars begin to fade\n[00:10.00] Talking to the ceiling when the city falls asleep"
  },
  {
    "id": "en-86",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Falling through the silence when nobody else is around\n[00:10.00] Wandering the alley until the morning breaks"
  },
  {
    "id": "en-87",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Falling through the silence in a world that never stops\n[00:10.00] Writing down a memory with a quiet kind of grace"
  },
  {
    "id": "en-88",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Standing in the doorway in the middle of July\n[00:10.00] Hiding from the winter as the river meets the sea"
  },
  {
    "id": "en-89",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Standing in the doorway through the static and the noise\n[00:10.00] Searching for the answer through the static and the noise"
  },
  {
    "id": "en-90",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Standing in the doorway until the morning breaks\n[00:10.00] Holding onto summer in a world that never stops"
  },
  {
    "id": "en-91",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Standing in the doorway underneath the silver sky\n[00:10.00] Counting every heartbeat when the city falls asleep"
  },
  {
    "id": "en-92",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Standing in the doorway like a whisper in the wind\n[00:10.00] Talking to the ceiling until the morning breaks"
  },
  {
    "id": "en-93",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Standing in the doorway with your hand inside of mine\n[00:10.00] Wandering the alley with a quiet kind of grace"
  },
  {
    "id": "en-94",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Standing in the doorway as the river meets the sea\n[00:10.00] Writing down a memory before we lose our way"
  },
  {
    "id": "en-95",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Standing in the doorway when the city falls asleep\n[00:10.00] Burning all the letters underneath the silver sky"
  },
  {
    "id": "en-96",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Listening to the thunder when nobody else is around\n[00:10.00] Searching for the answer in a world that never stops"
  },
  {
    "id": "en-97",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Listening to the thunder in a world that never stops\n[00:10.00] Holding onto summer when the city falls asleep"
  },
  {
    "id": "en-98",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Listening to the thunder with a quiet kind of grace\n[00:10.00] Counting every heartbeat until the morning breaks"
  },
  {
    "id": "en-99",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Listening to the thunder while the radio plays low\n[00:10.00] Talking to the ceiling with a quiet kind of grace"
  },
  {
    "id": "en-100",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Listening to the thunder even though the road is long\n[00:10.00] Wandering the alley before we lose our way"
  },
  {
    "id": "en-101",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Listening to the thunder in the middle of July\n[00:10.00] Writing down a memory underneath the silver sky"
  },
  {
    "id": "en-102",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Listening to the thunder through the static and the noise\n[00:10.00] Burning all the letters while the radio plays low"
  },
  {
    "id": "en-103",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Listening to the thunder until the morning breaks\n[00:10.00] Walking through the rain and I never felt so free"
  },
  {
    "id": "en-104",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Floating on the ocean as the river meets the sea\n[00:10.00] Holding onto summer until the morning breaks"
  },
  {
    "id": "en-105",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Floating on the ocean when the city falls asleep\n[00:10.00] Counting every heartbeat with a quiet kind of grace"
  },
  {
    "id": "en-106",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Floating on the ocean before we lose our way\n[00:10.00] Talking to the ceiling before we lose our way"
  },
  {
    "id": "en-107",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Floating on the ocean and I never felt so free\n[00:10.00] Wandering the alley underneath the silver sky"
  },
  {
    "id": "en-108",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Floating on the ocean till the stars begin to fade\n[00:10.00] Writing down a memory while the radio plays low"
  },
  {
    "id": "en-109",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Floating on the ocean when nobody else is around\n[00:10.00] Burning all the letters and I never felt so free"
  },
  {
    "id": "en-110",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Floating on the ocean in a world that never stops\n[00:10.00] Walking through the rain like a whisper in the wind"
  },
  {
    "id": "en-111",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Floating on the ocean with a quiet kind of grace\n[00:10.00] Driving down the highway even though the road is long"
  },
  {
    "id": "en-112",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Climbing up the hillside through the static and the noise\n[00:10.00] Counting every heartbeat before we lose our way"
  },
  {
    "id": "en-113",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Climbing up the hillside until the morning breaks\n[00:10.00] Talking to the ceiling underneath the silver sky"
  },
  {
    "id": "en-114",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Climbing up the hillside underneath the silver sky\n[00:10.00] Wandering the alley while the radio plays low"
  },
  {
    "id": "en-115",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Climbing up the hillside like a whisper in the wind\n[00:10.00] Writing down a memory and I never felt so free"
  },
  {
    "id": "en-116",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Climbing up the hillside with your hand inside of mine\n[00:10.00] Burning all the letters like a whisper in the wind"
  },
  {
    "id": "en-117",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Climbing up the hillside as the river meets the sea\n[00:10.00] Walking through the rain even though the road is long"
  },
  {
    "id": "en-118",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Climbing up the hillside when the city falls asleep\n[00:10.00] Driving down the highway till the stars begin to fade"
  },
  {
    "id": "en-119",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Climbing up the hillside before we lose our way\n[00:10.00] Dancing in the moonlight with your hand inside of mine"
  },
  {
    "id": "en-120",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Breathing in the midnight in a world that never stops\n[00:10.00] Talking to the ceiling while the radio plays low"
  },
  {
    "id": "en-121",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Breathing in the midnight with a quiet kind of grace\n[00:10.00] Wandering the alley and I never felt so free"
  },
  {
    "id": "en-122",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Breathing in the midnight while the radio plays low\n[00:10.00] Writing down a memory like a whisper in the wind"
  },
  {
    "id": "en-123",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Breathing in the midnight even though the road is long\n[00:10.00] Burning all the letters even though the road is long"
  },
  {
    "id": "en-124",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Breathing in the midnight in the middle of July\n[00:10.00] Walking through the rain till the stars begin to fade"
  },
  {
    "id": "en-125",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Breathing in the midnight through the static and the noise\n[00:10.00] Driving down the highway with your hand inside of mine"
  },
  {
    "id": "en-126",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Breathing in the midnight until the morning breaks\n[00:10.00] Dancing in the moonlight in the middle of July"
  },
  {
    "id": "en-127",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Breathing in the midnight underneath the silver sky\n[00:10.00] Waiting at the station when nobody else is around"
  },
  {
    "id": "en-128",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Hiding from the winter when the city falls asleep\n[00:10.00] Wandering the alley like a whisper in the wind"
  },
  {
    "id": "en-129",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Hiding from the winter before we lose our way\n[00:10.00] Writing down a memory even though the road is long"
  },
  {
    "id": "en-130",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Hiding from the winter and I never felt so free\n[00:10.00] Burning all the letters till the stars begin to fade"
  },
  {
    "id": "en-131",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Hiding from the winter till the stars begin to fade\n[00:10.00] Walking through the rain with your hand inside of mine"
  },
  {
    "id": "en-132",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Hiding from the winter when nobody else is around\n[00:10.00] Driving down the highway in the middle of July"
  },
  {
    "id": "en-133",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Hiding from the winter in a world that never stops\n[00:10.00] Dancing in the moonlight when nobody else is around"
  },
  {
    "id": "en-134",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Hiding from the winter with a quiet kind of grace\n[00:10.00] Waiting at the station as the river meets the sea"
  },
  {
    "id": "en-135",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Hiding from the winter while the radio plays low\n[00:10.00] Watching all the streetlights through the static and the noise"
  },
  {
    "id": "en-136",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Searching for the answer until the morning breaks\n[00:10.00] Writing down a memory till the stars begin to fade"
  },
  {
    "id": "en-137",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Searching for the answer underneath the silver sky\n[00:10.00] Burning all the letters with your hand inside of mine"
  },
  {
    "id": "en-138",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Searching for the answer like a whisper in the wind\n[00:10.00] Walking through the rain in the middle of July"
  },
  {
    "id": "en-139",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Searching for the answer with your hand inside of mine\n[00:10.00] Driving down the highway when nobody else is around"
  },
  {
    "id": "en-140",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Searching for the answer as the river meets the sea\n[00:10.00] Dancing in the moonlight as the river meets the sea"
  },
  {
    "id": "en-141",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Searching for the answer when the city falls asleep\n[00:10.00] Waiting at the station through the static and the noise"
  },
  {
    "id": "en-142",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Searching for the answer before we lose our way\n[00:10.00] Watching all the streetlights in a world that never stops"
  },
  {
    "id": "en-143",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Searching for the answer and I never felt so free\n[00:10.00] Running from the shadows when the city falls asleep"
  },
  {
    "id": "en-144",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Holding onto summer with a quiet kind of grace\n[00:10.00] Burning all the letters in the middle of July"
  },
  {
    "id": "en-145",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Holding onto summer while the radio plays low\n[00:10.00] Walking through the rain when nobody else is around"
  },
  {
    "id": "en-146",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Holding onto summer even though the road is long\n[00:10.00] Driving down the highway as the river meets the sea"
  },
  {
    "id": "en-147",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Holding onto summer in the middle of July\n[00:10.00] Dancing in the moonlight through the static and the noise"
  },
  {
    "id": "en-148",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Holding onto summer through the static and the noise\n[00:10.00] Waiting at the station in a world that never stops"
  },
  {
    "id": "en-149",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Holding onto summer until the morning breaks\n[00:10.00] Watching all the streetlights when the city falls asleep"
  },
  {
    "id": "en-150",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Holding onto summer underneath the silver sky\n[00:10.00] Running from the shadows until the morning breaks"
  },
  {
    "id": "en-151",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Holding onto summer like a whisper in the wind\n[00:10.00] Singing on the rooftop with a quiet kind of grace"
  },
  {
    "id": "en-152",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Counting every heartbeat before we lose our way\n[00:10.00] Walking through the rain as the river meets the sea"
  },
  {
    "id": "en-153",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Counting every heartbeat and I never felt so free\n[00:10.00] Driving down the highway through the static and the noise"
  },
  {
    "id": "en-154",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Counting every heartbeat till the stars begin to fade\n[00:10.00] Dancing in the moonlight in a world that never stops"
  },
  {
    "id": "en-155",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Counting every heartbeat when nobody else is around\n[00:10.00] Waiting at the station when the city falls asleep"
  },
  {
    "id": "en-156",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Counting every heartbeat in a world that never stops\n[00:10.00] Watching all the streetlights until the morning breaks"
  },
  {
    "id": "en-157",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Counting every heartbeat with a quiet kind of grace\n[00:10.00] Running from the shadows with a quiet kind of grace"
  },
  {
    "id": "en-158",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Counting every heartbeat while the radio plays low\n[00:10.00] Singing on the rooftop before we lose our way"
  },
  {
    "id": "en-159",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Counting every heartbeat even though the road is long\n[00:10.00] Dreaming by the harbor underneath the silver sky"
  },
  {
    "id": "en-160",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Talking to the ceiling underneath the silver sky\n[00:10.00] Driving down the highway in a world that never stops"
  },
  {
    "id": "en-161",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Talking to the ceiling like a whisper in the wind\n[00:10.00] Dancing in the moonlight when the city falls asleep"
  },
  {
    "id": "en-162",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Talking to the ceiling with your hand inside of mine\n[00:10.00] Waiting at the station until the morning breaks"
  },
  {
    "id": "en-163",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Talking to the ceiling as the river meets the sea\n[00:10.00] Watching all the streetlights with a quiet kind of grace"
  },
  {
    "id": "en-164",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Talking to the ceiling when the city falls asleep\n[00:10.00] Running from the shadows before we lose our way"
  },
  {
    "id": "en-165",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Talking to the ceiling before we lose our way\n[00:10.00] Singing on the rooftop underneath the silver sky"
  },
  {
    "id": "en-166",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Talking to the ceiling and I never felt so free\n[00:10.00] Dreaming by the harbor while the radio plays low"
  },
  {
    "id": "en-167",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Talking to the ceiling till the stars begin to fade\n[00:10.00] Looking through the window and I never felt so free"
  },
  {
    "id": "en-168",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Wandering the alley while the radio plays low\n[00:10.00] Dancing in the moonlight until the morning breaks"
  },
  {
    "id": "en-169",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Wandering the alley even though the road is long\n[00:10.00] Waiting at the station with a quiet kind of grace"
  },
  {
    "id": "en-170",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Wandering the alley in the middle of July\n[00:10.00] Watching all the streetlights before we lose our way"
  },
  {
    "id": "en-171",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Wandering the alley through the static and the noise\n[00:10.00] Running from the shadows underneath the silver sky"
  },
  {
    "id": "en-172",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Wandering the alley until the morning breaks\n[00:10.00] Singing on the rooftop while the radio plays low"
  },
  {
    "id": "en-173",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Wandering the alley underneath the silver sky\n[00:10.00] Dreaming by the harbor and I never felt so free"
  },
  {
    "id": "en-174",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Wandering the alley like a whisper in the wind\n[00:10.00] Looking through the window like a whisper in the wind"
  },
  {
    "id": "en-175",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Wandering the alley with your hand inside of mine\n[00:10.00] Chasing every sunrise even though the road is long"
  },
  {
    "id": "en-176",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Writing down a memory and I never felt so free\n[00:10.00] Waiting at the station before we lose our way"
  },
  {
    "id": "en-177",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Writing down a memory till the stars begin to fade\n[00:10.00] Watching all the streetlights underneath the silver sky"
  },
  {
    "id": "en-178",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Writing down a memory when nobody else is around\n[00:10.00] Running from the shadows while the radio plays low"
  },
  {
    "id": "en-179",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Writing down a memory in a world that never stops\n[00:10.00] Singing on the rooftop and I never felt so free"
  },
  {
    "id": "en-180",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Writing down a memory with a quiet kind of grace\n[00:10.00] Dreaming by the harbor like a whisper in the wind"
  },
  {
    "id": "en-181",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Writing down a memory while the radio plays low\n[00:10.00] Looking through the window even though the road is long"
  },
  {
    "id": "en-182",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Writing down a memory even though the road is long\n[00:10.00] Chasing every sunrise till the stars begin to fade"
  },
  {
    "id": "en-183",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Writing down a memory in the middle of July\n[00:10.00] Falling through the silence with your hand inside of mine"
  },
  {
    "id": "en-184",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Burning all the letters like a whisper in the wind\n[00:10.00] Watching all the streetlights while the radio plays low"
  },
  {
    "id": "en-185",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Burning all the letters with your hand inside of mine\n[00:10.00] Running from the shadows and I never felt so free"
  },
  {
    "id": "en-186",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Burning all the letters as the river meets the sea\n[00:10.00] Singing on the rooftop like a whisper in the wind"
  },
  {
    "id": "en-187",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Burning all the letters when the city falls asleep\n[00:10.00] Dreaming by the harbor even though the road is long"
  },
  {
    "id": "en-188",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Burning all the letters before we lose our way\n[00:10.00] Looking through the window till the stars begin to fade"
  },
  {
    "id": "en-189",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Burning all the letters and I never felt so free\n[00:10.00] Chasing every sunrise with your hand inside of mine"
  },
  {
    "id": "en-190",
    "split": "dev",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Burning all the letters till the stars begin to fade\n[00:10.00] Falling through the silence in the middle of July"
  },
  {
    "id": "en-191",
    "split": "eval",
    "category": "english",
    "expected": "english",
    "text": "[00:05.00] Burning all the letters when nobody else is around\n[00:10.00] Standing in the doorway when nobody else is around"
  },
  {
    "id": "en-192",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Yeah I'm lowkey tryna keep my head above the water\n[00:09.00] Don't you worry bout the rumors they be spreading"
  },
  {
    "id": "en-193",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] My feet are sore from walking a mere two miles\n[00:09.00] Bam went the thunder as the storm rolled in"
  },
  {
    "id": "en-194",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Brooklyn bridges hum beneath the evening train\n[00:09.00] Hey hey hey we are young and alive forever"
  },
  {
    "id": "en-195",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Gotta shake the bad energy and keep it moving\n[00:09.00] Y'all don't even know the half of what we went through"
  },
  {
    "id": "en-196",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Koi glide across the pond beneath the willow tree\n[00:09.00] Don't dare forget the promise that you made to me"
  },
  {
    "id": "en-197",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Seattle skies are painted in soft charcoal gray\n[00:09.00] London calling through the fog of December"
  },
  {
    "id": "en-198",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Kinda crazy how a single moment changes everything\n[00:09.00] Gonna turn the speakers up until the walls shake"
  },
  {
    "id": "en-199",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] She wore a red ribbon in her grand old hat\n[00:09.00] I dare you to step inside the grand hall tonight"
  },
  {
    "id": "en-200",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Shine bright shine bright through the darkest hour\n[00:09.00] Paris mornings smell like coffee and rain"
  },
  {
    "id": "en-201",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Sorta feels like we been here a thousand times before\n[00:09.00] We been vibing on the rooftop since eleven thirty"
  },
  {
    "id": "en-202",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] His throat was sore from singing every single verse\n[00:09.00] Per the treaty of a bygone era without sin"
  },
  {
    "id": "en-203",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Tokyo lights reflect on the wet pavement\n[00:09.00] Oh baby yeah oh baby hold me close tonight"
  },
  {
    "id": "en-204",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Yeah I'm lowkey tryna keep my head above the water\n[00:09.00] Don't you worry bout the rumors they be spreading"
  },
  {
    "id": "en-205",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] My feet are sore from walking a mere two miles\n[00:09.00] Bam went the thunder as the storm rolled in"
  },
  {
    "id": "en-206",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Nashville guitars echo down Broadway tonight\n[00:09.00] Stay with me stay with me till the dawn arrives"
  },
  {
    "id": "en-207",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Gotta shake the bad energy and keep it moving\n[00:09.00] Y'all don't even know the half of what we went through"
  },
  {
    "id": "en-208",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Koi glide across the pond beneath the willow tree\n[00:09.00] Don't dare forget the promise that you made to me"
  },
  {
    "id": "en-209",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Hey hey hey we are young and alive forever\n[00:09.00] Brooklyn bridges hum beneath the evening train"
  },
  {
    "id": "en-210",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Kinda crazy how a single moment changes everything\n[00:09.00] Gonna turn the speakers up until the walls shake"
  },
  {
    "id": "en-211",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] She wore a red ribbon in her grand old hat\n[00:09.00] I dare you to step inside the grand hall tonight"
  },
  {
    "id": "en-212",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] London calling through the fog of December\n[00:09.00] Seattle skies are painted in soft charcoal gray"
  },
  {
    "id": "en-213",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Sorta feels like we been here a thousand times before\n[00:09.00] We been vibing on the rooftop since eleven thirty"
  },
  {
    "id": "en-214",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] His throat was sore from singing every single verse\n[00:09.00] Per the treaty of a bygone era without sin"
  },
  {
    "id": "en-215",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Paris mornings smell like coffee and rain\n[00:09.00] Shine bright shine bright through the darkest hour"
  },
  {
    "id": "en-216",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Yeah I'm lowkey tryna keep my head above the water\n[00:09.00] Don't you worry bout the rumors they be spreading"
  },
  {
    "id": "en-217",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] My feet are sore from walking a mere two miles\n[00:09.00] Bam went the thunder as the storm rolled in"
  },
  {
    "id": "en-218",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Oh baby yeah oh baby hold me close tonight\n[00:09.00] Tokyo lights reflect on the wet pavement"
  },
  {
    "id": "en-219",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Gotta shake the bad energy and keep it moving\n[00:09.00] Y'all don't even know the half of what we went through"
  },
  {
    "id": "en-220",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Koi glide across the pond beneath the willow tree\n[00:09.00] Don't dare forget the promise that you made to me"
  },
  {
    "id": "en-221",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Stay with me stay with me till the dawn arrives\n[00:09.00] Nashville guitars echo down Broadway tonight"
  },
  {
    "id": "en-222",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Kinda crazy how a single moment changes everything\n[00:09.00] Gonna turn the speakers up until the walls shake"
  },
  {
    "id": "en-223",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] She wore a red ribbon in her grand old hat\n[00:09.00] I dare you to step inside the grand hall tonight"
  },
  {
    "id": "en-224",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Brooklyn bridges hum beneath the evening train\n[00:09.00] Hey hey hey we are young and alive forever"
  },
  {
    "id": "en-225",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Sorta feels like we been here a thousand times before\n[00:09.00] We been vibing on the rooftop since eleven thirty"
  },
  {
    "id": "en-226",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] His throat was sore from singing every single verse\n[00:09.00] Per the treaty of a bygone era without sin"
  },
  {
    "id": "en-227",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Seattle skies are painted in soft charcoal gray\n[00:09.00] London calling through the fog of December"
  },
  {
    "id": "en-228",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Yeah I'm lowkey tryna keep my head above the water\n[00:09.00] Don't you worry bout the rumors they be spreading"
  },
  {
    "id": "en-229",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] My feet are sore from walking a mere two miles\n[00:09.00] Bam went the thunder as the storm rolled in"
  },
  {
    "id": "en-230",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Shine bright shine bright through the darkest hour\n[00:09.00] Paris mornings smell like coffee and rain"
  },
  {
    "id": "en-231",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Gotta shake the bad energy and keep it moving\n[00:09.00] Y'all don't even know the half of what we went through"
  },
  {
    "id": "en-232",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Koi glide across the pond beneath the willow tree\n[00:09.00] Don't dare forget the promise that you made to me"
  },
  {
    "id": "en-233",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Tokyo lights reflect on the wet pavement\n[00:09.00] Oh baby yeah oh baby hold me close tonight"
  },
  {
    "id": "en-234",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Kinda crazy how a single moment changes everything\n[00:09.00] Gonna turn the speakers up until the walls shake"
  },
  {
    "id": "en-235",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] She wore a red ribbon in her grand old hat\n[00:09.00] I dare you to step inside the grand hall tonight"
  },
  {
    "id": "en-236",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Nashville guitars echo down Broadway tonight\n[00:09.00] Stay with me stay with me till the dawn arrives"
  },
  {
    "id": "en-237",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Sorta feels like we been here a thousand times before\n[00:09.00] We been vibing on the rooftop since eleven thirty"
  },
  {
    "id": "en-238",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] His throat was sore from singing every single verse\n[00:09.00] Per the treaty of a bygone era without sin"
  },
  {
    "id": "en-239",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Hey hey hey we are young and alive forever\n[00:09.00] Brooklyn bridges hum beneath the evening train"
  },
  {
    "id": "en-240",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Yeah I'm lowkey tryna keep my head above the water\n[00:09.00] Don't you worry bout the rumors they be spreading"
  },
  {
    "id": "en-241",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] My feet are sore from walking a mere two miles\n[00:09.00] Bam went the thunder as the storm rolled in"
  },
  {
    "id": "en-242",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] London calling through the fog of December\n[00:09.00] Seattle skies are painted in soft charcoal gray"
  },
  {
    "id": "en-243",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Gotta shake the bad energy and keep it moving\n[00:09.00] Y'all don't even know the half of what we went through"
  },
  {
    "id": "en-244",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Koi glide across the pond beneath the willow tree\n[00:09.00] Don't dare forget the promise that you made to me"
  },
  {
    "id": "en-245",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Paris mornings smell like coffee and rain\n[00:09.00] Shine bright shine bright through the darkest hour"
  },
  {
    "id": "en-246",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Kinda crazy how a single moment changes everything\n[00:09.00] Gonna turn the speakers up until the walls shake"
  },
  {
    "id": "en-247",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] She wore a red ribbon in her grand old hat\n[00:09.00] I dare you to step inside the grand hall tonight"
  },
  {
    "id": "en-248",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Oh baby yeah oh baby hold me close tonight\n[00:09.00] Tokyo lights reflect on the wet pavement"
  },
  {
    "id": "en-249",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Sorta feels like we been here a thousand times before\n[00:09.00] We been vibing on the rooftop since eleven thirty"
  },
  {
    "id": "en-250",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] His throat was sore from singing every single verse\n[00:09.00] Per the treaty of a bygone era without sin"
  },
  {
    "id": "en-251",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Stay with me stay with me till the dawn arrives\n[00:09.00] Nashville guitars echo down Broadway tonight"
  },
  {
    "id": "en-252",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Yeah I'm lowkey tryna keep my head above the water\n[00:09.00] Don't you worry bout the rumors they be spreading"
  },
  {
    "id": "en-253",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] My feet are sore from walking a mere two miles\n[00:09.00] Bam went the thunder as the storm rolled in"
  },
  {
    "id": "en-254",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Brooklyn bridges hum beneath the evening train\n[00:09.00] Hey hey hey we are young and alive forever"
  },
  {
    "id": "en-255",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Gotta shake the bad energy and keep it moving\n[00:09.00] Y'all don't even know the half of what we went through"
  },
  {
    "id": "en-256",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Koi glide across the pond beneath the willow tree\n[00:09.00] Don't dare forget the promise that you made to me"
  },
  {
    "id": "en-257",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Seattle skies are painted in soft charcoal gray\n[00:09.00] London calling through the fog of December"
  },
  {
    "id": "en-258",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Kinda crazy how a single moment changes everything\n[00:09.00] Gonna turn the speakers up until the walls shake"
  },
  {
    "id": "en-259",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] She wore a red ribbon in her grand old hat\n[00:09.00] I dare you to step inside the grand hall tonight"
  },
  {
    "id": "en-260",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Shine bright shine bright through the darkest hour\n[00:09.00] Paris mornings smell like coffee and rain"
  },
  {
    "id": "en-261",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Sorta feels like we been here a thousand times before\n[00:09.00] We been vibing on the rooftop since eleven thirty"
  },
  {
    "id": "en-262",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] His throat was sore from singing every single verse\n[00:09.00] Per the treaty of a bygone era without sin"
  },
  {
    "id": "en-263",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Tokyo lights reflect on the wet pavement\n[00:09.00] Oh baby yeah oh baby hold me close tonight"
  },
  {
    "id": "en-264",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Yeah I'm lowkey tryna keep my head above the water\n[00:09.00] Don't you worry bout the rumors they be spreading"
  },
  {
    "id": "en-265",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] My feet are sore from walking a mere two miles\n[00:09.00] Bam went the thunder as the storm rolled in"
  },
  {
    "id": "en-266",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Nashville guitars echo down Broadway tonight\n[00:09.00] Stay with me stay with me till the dawn arrives"
  },
  {
    "id": "en-267",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Gotta shake the bad energy and keep it moving\n[00:09.00] Y'all don't even know the half of what we went through"
  },
  {
    "id": "en-268",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Koi glide across the pond beneath the willow tree\n[00:09.00] Don't dare forget the promise that you made to me"
  },
  {
    "id": "en-269",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Hey hey hey we are young and alive forever\n[00:09.00] Brooklyn bridges hum beneath the evening train"
  },
  {
    "id": "en-270",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Kinda crazy how a single moment changes everything\n[00:09.00] Gonna turn the speakers up until the walls shake"
  },
  {
    "id": "en-271",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] She wore a red ribbon in her grand old hat\n[00:09.00] I dare you to step inside the grand hall tonight"
  },
  {
    "id": "en-272",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] London calling through the fog of December\n[00:09.00] Seattle skies are painted in soft charcoal gray"
  },
  {
    "id": "en-273",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Sorta feels like we been here a thousand times before\n[00:09.00] We been vibing on the rooftop since eleven thirty"
  },
  {
    "id": "en-274",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] His throat was sore from singing every single verse\n[00:09.00] Per the treaty of a bygone era without sin"
  },
  {
    "id": "en-275",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Paris mornings smell like coffee and rain\n[00:09.00] Shine bright shine bright through the darkest hour"
  },
  {
    "id": "en-276",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Yeah I'm lowkey tryna keep my head above the water\n[00:09.00] Don't you worry bout the rumors they be spreading"
  },
  {
    "id": "en-277",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] My feet are sore from walking a mere two miles\n[00:09.00] Bam went the thunder as the storm rolled in"
  },
  {
    "id": "en-278",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Oh baby yeah oh baby hold me close tonight\n[00:09.00] Tokyo lights reflect on the wet pavement"
  },
  {
    "id": "en-279",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Gotta shake the bad energy and keep it moving\n[00:09.00] Y'all don't even know the half of what we went through"
  },
  {
    "id": "en-280",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Koi glide across the pond beneath the willow tree\n[00:09.00] Don't dare forget the promise that you made to me"
  },
  {
    "id": "en-281",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Stay with me stay with me till the dawn arrives\n[00:09.00] Nashville guitars echo down Broadway tonight"
  },
  {
    "id": "en-282",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Kinda crazy how a single moment changes everything\n[00:09.00] Gonna turn the speakers up until the walls shake"
  },
  {
    "id": "en-283",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] She wore a red ribbon in her grand old hat\n[00:09.00] I dare you to step inside the grand hall tonight"
  },
  {
    "id": "en-284",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Brooklyn bridges hum beneath the evening train\n[00:09.00] Hey hey hey we are young and alive forever"
  },
  {
    "id": "en-285",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Sorta feels like we been here a thousand times before\n[00:09.00] We been vibing on the rooftop since eleven thirty"
  },
  {
    "id": "en-286",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] His throat was sore from singing every single verse\n[00:09.00] Per the treaty of a bygone era without sin"
  },
  {
    "id": "en-287",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Seattle skies are painted in soft charcoal gray\n[00:09.00] London calling through the fog of December"
  },
  {
    "id": "en-288",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Yeah I'm lowkey tryna keep my head above the water\n[00:09.00] Don't you worry bout the rumors they be spreading"
  },
  {
    "id": "en-289",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] My feet are sore from walking a mere two miles\n[00:09.00] Bam went the thunder as the storm rolled in"
  },
  {
    "id": "en-290",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Shine bright shine bright through the darkest hour\n[00:09.00] Paris mornings smell like coffee and rain"
  },
  {
    "id": "en-291",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Gotta shake the bad energy and keep it moving\n[00:09.00] Y'all don't even know the half of what we went through"
  },
  {
    "id": "en-292",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Koi glide across the pond beneath the willow tree\n[00:09.00] Don't dare forget the promise that you made to me"
  },
  {
    "id": "en-293",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Tokyo lights reflect on the wet pavement\n[00:09.00] Oh baby yeah oh baby hold me close tonight"
  },
  {
    "id": "en-294",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Kinda crazy how a single moment changes everything\n[00:09.00] Gonna turn the speakers up until the walls shake"
  },
  {
    "id": "en-295",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] She wore a red ribbon in her grand old hat\n[00:09.00] I dare you to step inside the grand hall tonight"
  },
  {
    "id": "en-296",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Nashville guitars echo down Broadway tonight\n[00:09.00] Stay with me stay with me till the dawn arrives"
  },
  {
    "id": "en-297",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Sorta feels like we been here a thousand times before\n[00:09.00] We been vibing on the rooftop since eleven thirty"
  },
  {
    "id": "en-298",
    "split": "dev",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] His throat was sore from singing every single verse\n[00:09.00] Per the treaty of a bygone era without sin"
  },
  {
    "id": "en-299",
    "split": "eval",
    "category": "english-hard",
    "expected": "english",
    "text": "[00:04.00] Hey hey hey we are young and alive forever\n[00:09.00] Brooklyn bridges hum beneath the evening train"
  },
  {
    "id": "ne-300",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] என்னை மறவாதே என் உயிரே\n[00:09.00] காதல் என்பது வானவில் போல"
  },
  {
    "id": "ne-301",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] காதல் என்பது வானவில் போல\n[00:09.00] காதல் என்பது வானவில் போல"
  },
  {
    "id": "ne-302",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] மழை துளி மண்ணில் விழும் ஓசை\n[00:09.00] காதல் என்பது வானவில் போல"
  },
  {
    "id": "ne-303",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] நிலவு வந்து என்னை தொட்டு சென்றது\n[00:09.00] காதல் என்பது வானவில் போல"
  },
  {
    "id": "ne-304",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] உன் சிரிப்பில் என் உலகம் அடங்கும்\n[00:09.00] காதல் என்பது வானவில் போல"
  },
  {
    "id": "ne-305",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] இரவு முழுவதும் உன் நினைவுகள்\n[00:09.00] காதல் என்பது வானவில் போல"
  },
  {
    "id": "ne-306",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] காற்றோடு பேசும் என் இதயம்\n[00:09.00] காதல் என்பது வானவில் போல"
  },
  {
    "id": "ne-307",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] வானம் எங்கும் உன் முகம் தெரிகிறது\n[00:09.00] காதல் என்பது வானவில் போல"
  },
  {
    "id": "ne-308",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] தனிமையில் வாடும் என் நெஞ்சம்\n[00:09.00] காதல் என்பது வானவில் போல"
  },
  {
    "id": "ne-309",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] இசை போல என் வாழ்வில் வந்தாய்\n[00:09.00] காதல் என்பது வானவில் போல"
  },
  {
    "id": "ne-310",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] கண்கள் இரண்டும் உன்னை தேடுதே\n[00:09.00] காதல் என்பது வானவில் போல"
  },
  {
    "id": "ne-311",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] பூக்கள் மலரும் காலை பொழுதில்\n[00:09.00] காதல் என்பது வானவில் போல"
  },
  {
    "id": "ne-312",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] दिल की धड़कन तुझसे जुड़ी है\n[00:09.00] चाँदनी रात में तेरा इंतज़ार है"
  },
  {
    "id": "ne-313",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] चाँदनी रात में तेरा इंतज़ार है\n[00:09.00] चाँदनी रात में तेरा इंतज़ार है"
  },
  {
    "id": "ne-314",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] मोहब्बत की राह में हम चल पड़े\n[00:09.00] चाँदनी रात में तेरा इंतज़ार है"
  },
  {
    "id": "ne-315",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] साँसों में बसी है तेरी खुशबू\n[00:09.00] चाँदनी रात में तेरा इंतज़ार है"
  },
  {
    "id": "ne-316",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] आँखों के सपने सच हो गए आज\n[00:09.00] चाँदनी रात में तेरा इंतज़ार है"
  },
  {
    "id": "ne-317",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] बारिश की बूंदें गाती हैं गीत\n[00:09.00] चाँदनी रात में तेरा इंतज़ार है"
  },
  {
    "id": "ne-318",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] ज़िंदगी का सफर तेरे साथ सुंदर है\n[00:09.00] चाँदनी रात में तेरा इंतज़ार है"
  },
  {
    "id": "ne-319",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] खामोशी भी अब बात करने लगी\n[00:09.00] चाँदनी रात में तेरा इंतज़ार है"
  },
  {
    "id": "ne-320",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] तेरे बिना ये शहर सूना लगता है\n[00:09.00] चाँदनी रात में तेरा इंतज़ार है"
  },
  {
    "id": "ne-321",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] हवाओं ने फिर तेरा नाम लिया\n[00:09.00] चाँदनी रात में तेरा इंतज़ार है"
  },
  {
    "id": "ne-322",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] रात के साये में दीप जलते हैं\n[00:09.00] चाँदनी रात में तेरा इंतज़ार है"
  },
  {
    "id": "ne-323",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] प्यार का मौसम लौट आया है\n[00:09.00] चाँदनी रात में तेरा इंतज़ार है"
  },
  {
    "id": "ne-324",
    "split": "dev",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] నీ నవ్వులో నా ప్రపంచం ఉంది\n[00:09.00] వెన్నెల రాత్రిలో నీ జ్ఞాపకాలు"
  },
  {
    "id": "ne-325",
    "split": "eval",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] వెన్నెల రాత్రిలో నీ జ్ఞాపకాలు\n[00:09.00] వెన్నెల రాత్రిలో నీ జ్ఞాపకాలు"
  },
  {
    "id": "ne-326",
    "split": "dev",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] హృదయం నిన్ను మాత్రమే కోరుతోంది\n[00:09.00] వెన్నెల రాత్రిలో నీ జ్ఞాపకాలు"
  },
  {
    "id": "ne-327",
    "split": "eval",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] గాలి పాటలా నీ మాటలు విన్నాను\n[00:09.00] వెన్నెల రాత్రిలో నీ జ్ఞాపకాలు"
  },
  {
    "id": "ne-328",
    "split": "dev",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] ఆకాశంలో తారలన్నీ నీ కోసమే\n[00:09.00] వెన్నెల రాత్రిలో నీ జ్ఞాపకాలు"
  },
  {
    "id": "ne-329",
    "split": "eval",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] ప్రేమ అనేది ఒక మధుర గీతం\n[00:09.00] వెన్నెల రాత్రిలో నీ జ్ఞాపకాలు"
  },
  {
    "id": "ne-330",
    "split": "dev",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] നിലാവിന്റെ വെളിച്ചത്തിൽ നിന്റെ ഓർമ്മകൾ\n[00:09.00] മഴത്തുള്ളികൾ പാടുന്ന രാത്രിയിൽ"
  },
  {
    "id": "ne-331",
    "split": "eval",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] മഴത്തുള്ളികൾ പാടുന്ന രാത്രിയിൽ\n[00:09.00] മഴത്തുള്ളികൾ പാടുന്ന രാത്രിയിൽ"
  },
  {
    "id": "ne-332",
    "split": "dev",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] എന്റെ ഹൃദയം നിന്നെ തേടുന്നു\n[00:09.00] മഴത്തുള്ളികൾ പാടുന്ന രാത്രിയിൽ"
  },
  {
    "id": "ne-333",
    "split": "eval",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] കാറ്റേ നീ എന്റെ സന്ദേശം കൊണ്ടുപോകൂ\n[00:09.00] മഴത്തുള്ളികൾ പാടുന്ന രാത്രിയിൽ"
  },
  {
    "id": "ne-334",
    "split": "dev",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] സ്വപ്നങ്ങൾ പൂക്കുന്ന പ്രഭാതത്തിൽ\n[00:09.00] മഴത്തുള്ളികൾ പാടുന്ന രാത്രിയിൽ"
  },
  {
    "id": "ne-335",
    "split": "eval",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] പ്രണയത്തിന്റെ മധുര സംഗീതം\n[00:09.00] മഴത്തുള്ളികൾ പാടുന്ന രാത്രിയിൽ"
  },
  {
    "id": "ne-336",
    "split": "dev",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ಬೆಳದಿಂಗಳ ರಾತ್ರಿಯಲ್ಲಿ ನಿನ್ನ ನೆನಪು\n[00:09.00] ನನ್ನ ಹೃದಯದ ಹಾಡು ನಿನಗಾಗಿ"
  },
  {
    "id": "ne-337",
    "split": "eval",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ನನ್ನ ಹೃದಯದ ಹಾಡು ನಿನಗಾಗಿ\n[00:09.00] ನನ್ನ ಹೃದಯದ ಹಾಡು ನಿನಗಾಗಿ"
  },
  {
    "id": "ne-338",
    "split": "dev",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ಮಳೆಯ ಹನಿಯಲ್ಲಿ ಪ್ರೀತಿಯ ಸವಿ\n[00:09.00] ನನ್ನ ಹೃದಯದ ಹಾಡು ನಿನಗಾಗಿ"
  },
  {
    "id": "ne-339",
    "split": "eval",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ಕನಸುಗಳ ಲೋಕದಲ್ಲಿ ನಾವು ಇಬ್ಬರು\n[00:09.00] ನನ್ನ ಹೃದಯದ ಹಾಡು ನಿನಗಾಗಿ"
  },
  {
    "id": "ne-340",
    "split": "dev",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ಗಾಳಿಯ ಜತೆಗೆ ತೇಲಿ ಬರುವ ಗೀತೆ\n[00:09.00] ನನ್ನ ಹೃದಯದ ಹಾಡು ನಿನಗಾಗಿ"
  },
  {
    "id": "ne-341",
    "split": "eval",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ನಗುವಿನ ಹಿಂದೆ ಅಡಗಿದೆ ಪ್ರೀತಿ\n[00:09.00] ನನ್ನ ಹೃದಯದ ಹಾಡು ನಿನಗಾಗಿ"
  },
  {
    "id": "ne-342",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 사랑해 너를 영원히 기억할게\n[00:09.00] 오늘 밤 별빛 아래서 춤을 춰요"
  },
  {
    "id": "ne-343",
    "split": "eval",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 오늘 밤 별빛 아래서 춤을 춰요\n[00:09.00] 오늘 밤 별빛 아래서 춤을 춰요"
  },
  {
    "id": "ne-344",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 내 손을 잡아줘 떠나지 마요\n[00:09.00] 오늘 밤 별빛 아래서 춤을 춰요"
  },
  {
    "id": "ne-345",
    "split": "eval",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 꿈속에서도 너의 목소리가 들려\n[00:09.00] 오늘 밤 별빛 아래서 춤을 춰요"
  },
  {
    "id": "ne-346",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 차가운 바람이 불어오는 계절에\n[00:09.00] 오늘 밤 별빛 아래서 춤을 춰요"
  },
  {
    "id": "ne-347",
    "split": "eval",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 우리 함께 걸었던 그 거리를 기억해\n[00:09.00] 오늘 밤 별빛 아래서 춤을 춰요"
  },
  {
    "id": "ne-348",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 눈물이 흘러도 웃을 수 있어\n[00:09.00] 오늘 밤 별빛 아래서 춤을 춰요"
  },
  {
    "id": "ne-349",
    "split": "eval",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 시간이 지나도 변하지 않는 마음\n[00:09.00] 오늘 밤 별빛 아래서 춤을 춰요"
  },
  {
    "id": "ne-350",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 어둠 속에서 빛나는 너의 미소\n[00:09.00] 오늘 밤 별빛 아래서 춤을 춰요"
  },
  {
    "id": "ne-351",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 君の笑顔をずっと忘れないよ\n[00:09.00] 夜空の星に願いを込めるんだ"
  },
  {
    "id": "ne-352",
    "split": "dev",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 夜空の星に願いを込めるんだ\n[00:09.00] 夜空の星に願いを込めるんだ"
  },
  {
    "id": "ne-353",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 桜の花びらが風に舞い落ちる\n[00:09.00] 夜空の星に願いを込めるんだ"
  },
  {
    "id": "ne-354",
    "split": "dev",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 雨上がりの街に光が差し込む\n[00:09.00] 夜空の星に願いを込めるんだ"
  },
  {
    "id": "ne-355",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 心の奥で響く優しいメロディ\n[00:09.00] 夜空の星に願いを込めるんだ"
  },
  {
    "id": "ne-356",
    "split": "dev",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 明日へ続く道を手を繋いで歩く\n[00:09.00] 夜空の星に願いを込めるんだ"
  },
  {
    "id": "ne-357",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 静かな海辺で波の音を聴いている\n[00:09.00] 夜空の星に願いを込めるんだ"
  },
  {
    "id": "ne-358",
    "split": "dev",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 涙の向こうに新しい朝が来る\n[00:09.00] 夜空の星に願いを込めるんだ"
  },
  {
    "id": "ne-359",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 遠い記憶の中で君が笑う\n[00:09.00] 夜空の星に願いを込めるんだ"
  },
  {
    "id": "ne-360",
    "split": "dev",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 夜空中最亮的星照亮我的心\n[00:09.00] 微风轻轻吹过寂静的街道"
  },
  {
    "id": "ne-361",
    "split": "eval",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 微风轻轻吹过寂静的街道\n[00:09.00] 微风轻轻吹过寂静的街道"
  },
  {
    "id": "ne-362",
    "split": "dev",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 在回忆里寻找你的温柔微笑\n[00:09.00] 微风轻轻吹过寂静的街道"
  },
  {
    "id": "ne-363",
    "split": "eval",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 月光洒在平静的湖面上闪烁\n[00:09.00] 微风轻轻吹过寂静的街道"
  },
  {
    "id": "ne-364",
    "split": "dev",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 时光流逝却带不走我的思念\n[00:09.00] 微风轻轻吹过寂静的街道"
  },
  {
    "id": "ne-365",
    "split": "eval",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 雨后的彩虹挂在遥远的天边\n[00:09.00] 微风轻轻吹过寂静的街道"
  },
  {
    "id": "ne-366",
    "split": "dev",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Siempre te quiero en la noche sin final\n[00:09.00] Mi corazon late por tu dulce amor"
  },
  {
    "id": "ne-367",
    "split": "eval",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Mi corazon late por tu dulce amor\n[00:09.00] Mi corazon late por tu dulce amor"
  },
  {
    "id": "ne-368",
    "split": "dev",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Bailando bajo la luna hasta el amanecer\n[00:09.00] Mi corazon late por tu dulce amor"
  },
  {
    "id": "ne-369",
    "split": "eval",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Nunca voy a olvidar tus ojos brillantes\n[00:09.00] Mi corazon late por tu dulce amor"
  },
  {
    "id": "ne-370",
    "split": "dev",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Cuando el cielo se llena de estrellas doradas\n[00:09.00] Mi corazon late por tu dulce amor"
  },
  {
    "id": "ne-371",
    "split": "eval",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Contigo quiero caminar por todo el mundo\n[00:09.00] Mi corazon late por tu dulce amor"
  },
  {
    "id": "ne-372",
    "split": "dev",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] La musica suena fuerte en esta ciudad\n[00:09.00] Mi corazon late por tu dulce amor"
  },
  {
    "id": "ne-373",
    "split": "eval",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Cada momento contigo es un hermoso sueno\n[00:09.00] Mi corazon late por tu dulce amor"
  },
  {
    "id": "ne-374",
    "split": "dev",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Je t'aime toujours sous le ciel de Paris\n[00:09.00] Dans la nuit claire nous dansons ensemble"
  },
  {
    "id": "ne-375",
    "split": "eval",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Dans la nuit claire nous dansons ensemble\n[00:09.00] Dans la nuit claire nous dansons ensemble"
  },
  {
    "id": "ne-376",
    "split": "dev",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Mon coeur chante pour toi sans jamais s'arreter\n[00:09.00] Dans la nuit claire nous dansons ensemble"
  },
  {
    "id": "ne-377",
    "split": "eval",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Les etoiles brillent sur la mer tranquille\n[00:09.00] Dans la nuit claire nous dansons ensemble"
  },
  {
    "id": "ne-378",
    "split": "dev",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Pourquoi partir quand le soleil se leve\n[00:09.00] Dans la nuit claire nous dansons ensemble"
  },
  {
    "id": "ne-379",
    "split": "eval",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Tout le monde reve d'un amour eternel\n[00:09.00] Dans la nuit claire nous dansons ensemble"
  },
  {
    "id": "ne-380",
    "split": "dev",
    "category": "non-english-german",
    "expected": "non-english",
    "text": "[00:04.00] Ich liebe dich durch jede dunkle Nacht\n[00:09.00] Wir tanzen zusammen unter den Sternen"
  },
  {
    "id": "ne-381",
    "split": "eval",
    "category": "non-english-german",
    "expected": "non-english",
    "text": "[00:04.00] Wir tanzen zusammen unter den Sternen\n[00:09.00] Wir tanzen zusammen unter den Sternen"
  },
  {
    "id": "ne-382",
    "split": "dev",
    "category": "non-english-german",
    "expected": "non-english",
    "text": "[00:04.00] Mein Herz schlagt nur fur deine Stimme\n[00:09.00] Wir tanzen zusammen unter den Sternen"
  },
  {
    "id": "ne-383",
    "split": "eval",
    "category": "non-english-german",
    "expected": "non-english",
    "text": "[00:04.00] Der Wind erzahlt eine alte Geschichte\n[00:09.00] Wir tanzen zusammen unter den Sternen"
  },
  {
    "id": "ne-384",
    "split": "dev",
    "category": "non-english-german",
    "expected": "non-english",
    "text": "[00:04.00] Heute und morgen bleiben wir frei\n[00:09.00] Wir tanzen zusammen unter den Sternen"
  },
  {
    "id": "ne-385",
    "split": "eval",
    "category": "non-english-german",
    "expected": "non-english",
    "text": "[00:04.00] Das Licht am Himmel zeigt uns den Weg\n[00:09.00] Wir tanzen zusammen unter den Sternen"
  },
  {
    "id": "ne-386",
    "split": "dev",
    "category": "non-english-portuguese",
    "expected": "non-english",
    "text": "[00:04.00] Eu quero ficar contigo esta noite inteira\n[00:09.00] Meu coracao bate forte ao te ver chegar"
  },
  {
    "id": "ne-387",
    "split": "eval",
    "category": "non-english-portuguese",
    "expected": "non-english",
    "text": "[00:04.00] Meu coracao bate forte ao te ver chegar\n[00:09.00] Meu coracao bate forte ao te ver chegar"
  },
  {
    "id": "ne-388",
    "split": "dev",
    "category": "non-english-portuguese",
    "expected": "non-english",
    "text": "[00:04.00] A lua brilha sobre o mar sereno\n[00:09.00] Meu coracao bate forte ao te ver chegar"
  },
  {
    "id": "ne-389",
    "split": "eval",
    "category": "non-english-portuguese",
    "expected": "non-english",
    "text": "[00:04.00] Sempre vou lembrar do teu doce sorriso\n[00:09.00] Meu coracao bate forte ao te ver chegar"
  },
  {
    "id": "ne-390",
    "split": "dev",
    "category": "non-english-portuguese",
    "expected": "non-english",
    "text": "[00:04.00] A vida fica mais bela quando cantamos\n[00:09.00] Meu coracao bate forte ao te ver chegar"
  },
  {
    "id": "ne-391",
    "split": "eval",
    "category": "non-english-portuguese",
    "expected": "non-english",
    "text": "[00:04.00] Nao deixe o tempo apagar nossa paixao\n[00:09.00] Meu coracao bate forte ao te ver chegar"
  },
  {
    "id": "ne-392",
    "split": "dev",
    "category": "non-english-arabic",
    "expected": "non-english",
    "text": "[00:04.00] أحبك في كل لحظة من حياتي\n[00:09.00] القمر يضيء سماء الليل الهادئ"
  },
  {
    "id": "ne-393",
    "split": "eval",
    "category": "non-english-arabic",
    "expected": "non-english",
    "text": "[00:04.00] القمر يضيء سماء الليل الهادئ\n[00:09.00] القمر يضيء سماء الليل الهادئ"
  },
  {
    "id": "ne-394",
    "split": "dev",
    "category": "non-english-arabic",
    "expected": "non-english",
    "text": "[00:04.00] قلبي ينادي باسمك في الصمت\n[00:09.00] القمر يضيء سماء الليل الهادئ"
  },
  {
    "id": "ne-395",
    "split": "eval",
    "category": "non-english-arabic",
    "expected": "non-english",
    "text": "[00:04.00] الموسيقى تجمعنا تحت النجوم\n[00:09.00] القمر يضيء سماء الليل الهادئ"
  },
  {
    "id": "ne-396",
    "split": "dev",
    "category": "non-english-russian",
    "expected": "non-english",
    "text": "[00:04.00] Я люблю тебя под ночным небом\n[00:09.00] Звёзды светят над тихим городом"
  },
  {
    "id": "ne-397",
    "split": "eval",
    "category": "non-english-russian",
    "expected": "non-english",
    "text": "[00:04.00] Звёзды светят над тихим городом\n[00:09.00] Звёзды светят над тихим городом"
  },
  {
    "id": "ne-398",
    "split": "dev",
    "category": "non-english-russian",
    "expected": "non-english",
    "text": "[00:04.00] Моё сердце поёт о нашей мечте\n[00:09.00] Звёзды светят над тихим городом"
  },
  {
    "id": "ne-399",
    "split": "eval",
    "category": "non-english-russian",
    "expected": "non-english",
    "text": "[00:04.00] Ветер приносит воспоминания о лете\n[00:09.00] Звёзды светят над тихим городом"
  },
  {
    "id": "ne-400",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] என்னை மறவாதே என் உயிரே\n[00:09.00] மழை துளி மண்ணில் விழும் ஓசை"
  },
  {
    "id": "ne-401",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] காதல் என்பது வானவில் போல\n[00:09.00] மழை துளி மண்ணில் விழும் ஓசை"
  },
  {
    "id": "ne-402",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] மழை துளி மண்ணில் விழும் ஓசை\n[00:09.00] மழை துளி மண்ணில் விழும் ஓசை"
  },
  {
    "id": "ne-403",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] நிலவு வந்து என்னை தொட்டு சென்றது\n[00:09.00] மழை துளி மண்ணில் விழும் ஓசை"
  },
  {
    "id": "ne-404",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] உன் சிரிப்பில் என் உலகம் அடங்கும்\n[00:09.00] மழை துளி மண்ணில் விழும் ஓசை"
  },
  {
    "id": "ne-405",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] இரவு முழுவதும் உன் நினைவுகள்\n[00:09.00] மழை துளி மண்ணில் விழும் ஓசை"
  },
  {
    "id": "ne-406",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] காற்றோடு பேசும் என் இதயம்\n[00:09.00] மழை துளி மண்ணில் விழும் ஓசை"
  },
  {
    "id": "ne-407",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] வானம் எங்கும் உன் முகம் தெரிகிறது\n[00:09.00] மழை துளி மண்ணில் விழும் ஓசை"
  },
  {
    "id": "ne-408",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] தனிமையில் வாடும் என் நெஞ்சம்\n[00:09.00] மழை துளி மண்ணில் விழும் ஓசை"
  },
  {
    "id": "ne-409",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] இசை போல என் வாழ்வில் வந்தாய்\n[00:09.00] மழை துளி மண்ணில் விழும் ஓசை"
  },
  {
    "id": "ne-410",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] கண்கள் இரண்டும் உன்னை தேடுதே\n[00:09.00] மழை துளி மண்ணில் விழும் ஓசை"
  },
  {
    "id": "ne-411",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] பூக்கள் மலரும் காலை பொழுதில்\n[00:09.00] மழை துளி மண்ணில் விழும் ஓசை"
  },
  {
    "id": "ne-412",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] दिल की धड़कन तुझसे जुड़ी है\n[00:09.00] मोहब्बत की राह में हम चल पड़े"
  },
  {
    "id": "ne-413",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] चाँदनी रात में तेरा इंतज़ार है\n[00:09.00] मोहब्बत की राह में हम चल पड़े"
  },
  {
    "id": "ne-414",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] मोहब्बत की राह में हम चल पड़े\n[00:09.00] मोहब्बत की राह में हम चल पड़े"
  },
  {
    "id": "ne-415",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] साँसों में बसी है तेरी खुशबू\n[00:09.00] मोहब्बत की राह में हम चल पड़े"
  },
  {
    "id": "ne-416",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] आँखों के सपने सच हो गए आज\n[00:09.00] मोहब्बत की राह में हम चल पड़े"
  },
  {
    "id": "ne-417",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] बारिश की बूंदें गाती हैं गीत\n[00:09.00] मोहब्बत की राह में हम चल पड़े"
  },
  {
    "id": "ne-418",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] ज़िंदगी का सफर तेरे साथ सुंदर है\n[00:09.00] मोहब्बत की राह में हम चल पड़े"
  },
  {
    "id": "ne-419",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] खामोशी भी अब बात करने लगी\n[00:09.00] मोहब्बत की राह में हम चल पड़े"
  },
  {
    "id": "ne-420",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] तेरे बिना ये शहर सूना लगता है\n[00:09.00] मोहब्बत की राह में हम चल पड़े"
  },
  {
    "id": "ne-421",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] हवाओं ने फिर तेरा नाम लिया\n[00:09.00] मोहब्बत की राह में हम चल पड़े"
  },
  {
    "id": "ne-422",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] रात के साये में दीप जलते हैं\n[00:09.00] मोहब्बत की राह में हम चल पड़े"
  },
  {
    "id": "ne-423",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] प्यार का मौसम लौट आया है\n[00:09.00] मोहब्बत की राह में हम चल पड़े"
  },
  {
    "id": "ne-424",
    "split": "dev",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] నీ నవ్వులో నా ప్రపంచం ఉంది\n[00:09.00] హృదయం నిన్ను మాత్రమే కోరుతోంది"
  },
  {
    "id": "ne-425",
    "split": "eval",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] వెన్నెల రాత్రిలో నీ జ్ఞాపకాలు\n[00:09.00] హృదయం నిన్ను మాత్రమే కోరుతోంది"
  },
  {
    "id": "ne-426",
    "split": "dev",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] హృదయం నిన్ను మాత్రమే కోరుతోంది\n[00:09.00] హృదయం నిన్ను మాత్రమే కోరుతోంది"
  },
  {
    "id": "ne-427",
    "split": "eval",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] గాలి పాటలా నీ మాటలు విన్నాను\n[00:09.00] హృదయం నిన్ను మాత్రమే కోరుతోంది"
  },
  {
    "id": "ne-428",
    "split": "dev",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] ఆకాశంలో తారలన్నీ నీ కోసమే\n[00:09.00] హృదయం నిన్ను మాత్రమే కోరుతోంది"
  },
  {
    "id": "ne-429",
    "split": "eval",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] ప్రేమ అనేది ఒక మధుర గీతం\n[00:09.00] హృదయం నిన్ను మాత్రమే కోరుతోంది"
  },
  {
    "id": "ne-430",
    "split": "dev",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] നിലാവിന്റെ വെളിച്ചത്തിൽ നിന്റെ ഓർമ്മകൾ\n[00:09.00] എന്റെ ഹൃദയം നിന്നെ തേടുന്നു"
  },
  {
    "id": "ne-431",
    "split": "eval",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] മഴത്തുള്ളികൾ പാടുന്ന രാത്രിയിൽ\n[00:09.00] എന്റെ ഹൃദയം നിന്നെ തേടുന്നു"
  },
  {
    "id": "ne-432",
    "split": "dev",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] എന്റെ ഹൃദയം നിന്നെ തേടുന്നു\n[00:09.00] എന്റെ ഹൃദയം നിന്നെ തേടുന്നു"
  },
  {
    "id": "ne-433",
    "split": "eval",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] കാറ്റേ നീ എന്റെ സന്ദേശം കൊണ്ടുപോകൂ\n[00:09.00] എന്റെ ഹൃദയം നിന്നെ തേടുന്നു"
  },
  {
    "id": "ne-434",
    "split": "dev",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] സ്വപ്നങ്ങൾ പൂക്കുന്ന പ്രഭാതത്തിൽ\n[00:09.00] എന്റെ ഹൃദയം നിന്നെ തേടുന്നു"
  },
  {
    "id": "ne-435",
    "split": "eval",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] പ്രണയത്തിന്റെ മധുര സംഗീതം\n[00:09.00] എന്റെ ഹൃദയം നിന്നെ തേടുന്നു"
  },
  {
    "id": "ne-436",
    "split": "dev",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ಬೆಳದಿಂಗಳ ರಾತ್ರಿಯಲ್ಲಿ ನಿನ್ನ ನೆನಪು\n[00:09.00] ಮಳೆಯ ಹನಿಯಲ್ಲಿ ಪ್ರೀತಿಯ ಸವಿ"
  },
  {
    "id": "ne-437",
    "split": "eval",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ನನ್ನ ಹೃದಯದ ಹಾಡು ನಿನಗಾಗಿ\n[00:09.00] ಮಳೆಯ ಹನಿಯಲ್ಲಿ ಪ್ರೀತಿಯ ಸವಿ"
  },
  {
    "id": "ne-438",
    "split": "dev",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ಮಳೆಯ ಹನಿಯಲ್ಲಿ ಪ್ರೀತಿಯ ಸವಿ\n[00:09.00] ಮಳೆಯ ಹನಿಯಲ್ಲಿ ಪ್ರೀತಿಯ ಸವಿ"
  },
  {
    "id": "ne-439",
    "split": "eval",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ಕನಸುಗಳ ಲೋಕದಲ್ಲಿ ನಾವು ಇಬ್ಬರು\n[00:09.00] ಮಳೆಯ ಹನಿಯಲ್ಲಿ ಪ್ರೀತಿಯ ಸವಿ"
  },
  {
    "id": "ne-440",
    "split": "dev",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ಗಾಳಿಯ ಜತೆಗೆ ತೇಲಿ ಬರುವ ಗೀತೆ\n[00:09.00] ಮಳೆಯ ಹನಿಯಲ್ಲಿ ಪ್ರೀತಿಯ ಸವಿ"
  },
  {
    "id": "ne-441",
    "split": "eval",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ನಗುವಿನ ಹಿಂದೆ ಅಡಗಿದೆ ಪ್ರೀತಿ\n[00:09.00] ಮಳೆಯ ಹನಿಯಲ್ಲಿ ಪ್ರೀತಿಯ ಸವಿ"
  },
  {
    "id": "ne-442",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 사랑해 너를 영원히 기억할게\n[00:09.00] 내 손을 잡아줘 떠나지 마요"
  },
  {
    "id": "ne-443",
    "split": "eval",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 오늘 밤 별빛 아래서 춤을 춰요\n[00:09.00] 내 손을 잡아줘 떠나지 마요"
  },
  {
    "id": "ne-444",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 내 손을 잡아줘 떠나지 마요\n[00:09.00] 내 손을 잡아줘 떠나지 마요"
  },
  {
    "id": "ne-445",
    "split": "eval",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 꿈속에서도 너의 목소리가 들려\n[00:09.00] 내 손을 잡아줘 떠나지 마요"
  },
  {
    "id": "ne-446",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 차가운 바람이 불어오는 계절에\n[00:09.00] 내 손을 잡아줘 떠나지 마요"
  },
  {
    "id": "ne-447",
    "split": "eval",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 우리 함께 걸었던 그 거리를 기억해\n[00:09.00] 내 손을 잡아줘 떠나지 마요"
  },
  {
    "id": "ne-448",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 눈물이 흘러도 웃을 수 있어\n[00:09.00] 내 손을 잡아줘 떠나지 마요"
  },
  {
    "id": "ne-449",
    "split": "eval",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 시간이 지나도 변하지 않는 마음\n[00:09.00] 내 손을 잡아줘 떠나지 마요"
  },
  {
    "id": "ne-450",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 어둠 속에서 빛나는 너의 미소\n[00:09.00] 내 손을 잡아줘 떠나지 마요"
  },
  {
    "id": "ne-451",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 君の笑顔をずっと忘れないよ\n[00:09.00] 桜の花びらが風に舞い落ちる"
  },
  {
    "id": "ne-452",
    "split": "dev",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 夜空の星に願いを込めるんだ\n[00:09.00] 桜の花びらが風に舞い落ちる"
  },
  {
    "id": "ne-453",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 桜の花びらが風に舞い落ちる\n[00:09.00] 桜の花びらが風に舞い落ちる"
  },
  {
    "id": "ne-454",
    "split": "dev",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 雨上がりの街に光が差し込む\n[00:09.00] 桜の花びらが風に舞い落ちる"
  },
  {
    "id": "ne-455",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 心の奥で響く優しいメロディ\n[00:09.00] 桜の花びらが風に舞い落ちる"
  },
  {
    "id": "ne-456",
    "split": "dev",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 明日へ続く道を手を繋いで歩く\n[00:09.00] 桜の花びらが風に舞い落ちる"
  },
  {
    "id": "ne-457",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 静かな海辺で波の音を聴いている\n[00:09.00] 桜の花びらが風に舞い落ちる"
  },
  {
    "id": "ne-458",
    "split": "dev",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 涙の向こうに新しい朝が来る\n[00:09.00] 桜の花びらが風に舞い落ちる"
  },
  {
    "id": "ne-459",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 遠い記憶の中で君が笑う\n[00:09.00] 桜の花びらが風に舞い落ちる"
  },
  {
    "id": "ne-460",
    "split": "dev",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 夜空中最亮的星照亮我的心\n[00:09.00] 在回忆里寻找你的温柔微笑"
  },
  {
    "id": "ne-461",
    "split": "eval",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 微风轻轻吹过寂静的街道\n[00:09.00] 在回忆里寻找你的温柔微笑"
  },
  {
    "id": "ne-462",
    "split": "dev",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 在回忆里寻找你的温柔微笑\n[00:09.00] 在回忆里寻找你的温柔微笑"
  },
  {
    "id": "ne-463",
    "split": "eval",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 月光洒在平静的湖面上闪烁\n[00:09.00] 在回忆里寻找你的温柔微笑"
  },
  {
    "id": "ne-464",
    "split": "dev",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 时光流逝却带不走我的思念\n[00:09.00] 在回忆里寻找你的温柔微笑"
  },
  {
    "id": "ne-465",
    "split": "eval",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 雨后的彩虹挂在遥远的天边\n[00:09.00] 在回忆里寻找你的温柔微笑"
  },
  {
    "id": "ne-466",
    "split": "dev",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Siempre te quiero en la noche sin final\n[00:09.00] Bailando bajo la luna hasta el amanecer"
  },
  {
    "id": "ne-467",
    "split": "eval",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Mi corazon late por tu dulce amor\n[00:09.00] Bailando bajo la luna hasta el amanecer"
  },
  {
    "id": "ne-468",
    "split": "dev",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Bailando bajo la luna hasta el amanecer\n[00:09.00] Bailando bajo la luna hasta el amanecer"
  },
  {
    "id": "ne-469",
    "split": "eval",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Nunca voy a olvidar tus ojos brillantes\n[00:09.00] Bailando bajo la luna hasta el amanecer"
  },
  {
    "id": "ne-470",
    "split": "dev",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Cuando el cielo se llena de estrellas doradas\n[00:09.00] Bailando bajo la luna hasta el amanecer"
  },
  {
    "id": "ne-471",
    "split": "eval",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Contigo quiero caminar por todo el mundo\n[00:09.00] Bailando bajo la luna hasta el amanecer"
  },
  {
    "id": "ne-472",
    "split": "dev",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] La musica suena fuerte en esta ciudad\n[00:09.00] Bailando bajo la luna hasta el amanecer"
  },
  {
    "id": "ne-473",
    "split": "eval",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Cada momento contigo es un hermoso sueno\n[00:09.00] Bailando bajo la luna hasta el amanecer"
  },
  {
    "id": "ne-474",
    "split": "dev",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Je t'aime toujours sous le ciel de Paris\n[00:09.00] Mon coeur chante pour toi sans jamais s'arreter"
  },
  {
    "id": "ne-475",
    "split": "eval",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Dans la nuit claire nous dansons ensemble\n[00:09.00] Mon coeur chante pour toi sans jamais s'arreter"
  },
  {
    "id": "ne-476",
    "split": "dev",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Mon coeur chante pour toi sans jamais s'arreter\n[00:09.00] Mon coeur chante pour toi sans jamais s'arreter"
  },
  {
    "id": "ne-477",
    "split": "eval",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Les etoiles brillent sur la mer tranquille\n[00:09.00] Mon coeur chante pour toi sans jamais s'arreter"
  },
  {
    "id": "ne-478",
    "split": "dev",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Pourquoi partir quand le soleil se leve\n[00:09.00] Mon coeur chante pour toi sans jamais s'arreter"
  },
  {
    "id": "ne-479",
    "split": "eval",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Tout le monde reve d'un amour eternel\n[00:09.00] Mon coeur chante pour toi sans jamais s'arreter"
  },
  {
    "id": "ne-480",
    "split": "dev",
    "category": "non-english-german",
    "expected": "non-english",
    "text": "[00:04.00] Ich liebe dich durch jede dunkle Nacht\n[00:09.00] Mein Herz schlagt nur fur deine Stimme"
  },
  {
    "id": "ne-481",
    "split": "eval",
    "category": "non-english-german",
    "expected": "non-english",
    "text": "[00:04.00] Wir tanzen zusammen unter den Sternen\n[00:09.00] Mein Herz schlagt nur fur deine Stimme"
  },
  {
    "id": "ne-482",
    "split": "dev",
    "category": "non-english-german",
    "expected": "non-english",
    "text": "[00:04.00] Mein Herz schlagt nur fur deine Stimme\n[00:09.00] Mein Herz schlagt nur fur deine Stimme"
  },
  {
    "id": "ne-483",
    "split": "eval",
    "category": "non-english-german",
    "expected": "non-english",
    "text": "[00:04.00] Der Wind erzahlt eine alte Geschichte\n[00:09.00] Mein Herz schlagt nur fur deine Stimme"
  },
  {
    "id": "ne-484",
    "split": "dev",
    "category": "non-english-german",
    "expected": "non-english",
    "text": "[00:04.00] Heute und morgen bleiben wir frei\n[00:09.00] Mein Herz schlagt nur fur deine Stimme"
  },
  {
    "id": "ne-485",
    "split": "eval",
    "category": "non-english-german",
    "expected": "non-english",
    "text": "[00:04.00] Das Licht am Himmel zeigt uns den Weg\n[00:09.00] Mein Herz schlagt nur fur deine Stimme"
  },
  {
    "id": "ne-486",
    "split": "dev",
    "category": "non-english-portuguese",
    "expected": "non-english",
    "text": "[00:04.00] Eu quero ficar contigo esta noite inteira\n[00:09.00] A lua brilha sobre o mar sereno"
  },
  {
    "id": "ne-487",
    "split": "eval",
    "category": "non-english-portuguese",
    "expected": "non-english",
    "text": "[00:04.00] Meu coracao bate forte ao te ver chegar\n[00:09.00] A lua brilha sobre o mar sereno"
  },
  {
    "id": "ne-488",
    "split": "dev",
    "category": "non-english-portuguese",
    "expected": "non-english",
    "text": "[00:04.00] A lua brilha sobre o mar sereno\n[00:09.00] A lua brilha sobre o mar sereno"
  },
  {
    "id": "ne-489",
    "split": "eval",
    "category": "non-english-portuguese",
    "expected": "non-english",
    "text": "[00:04.00] Sempre vou lembrar do teu doce sorriso\n[00:09.00] A lua brilha sobre o mar sereno"
  },
  {
    "id": "ne-490",
    "split": "dev",
    "category": "non-english-portuguese",
    "expected": "non-english",
    "text": "[00:04.00] A vida fica mais bela quando cantamos\n[00:09.00] A lua brilha sobre o mar sereno"
  },
  {
    "id": "ne-491",
    "split": "eval",
    "category": "non-english-portuguese",
    "expected": "non-english",
    "text": "[00:04.00] Nao deixe o tempo apagar nossa paixao\n[00:09.00] A lua brilha sobre o mar sereno"
  },
  {
    "id": "ne-492",
    "split": "dev",
    "category": "non-english-arabic",
    "expected": "non-english",
    "text": "[00:04.00] أحبك في كل لحظة من حياتي\n[00:09.00] قلبي ينادي باسمك في الصمت"
  },
  {
    "id": "ne-493",
    "split": "eval",
    "category": "non-english-arabic",
    "expected": "non-english",
    "text": "[00:04.00] القمر يضيء سماء الليل الهادئ\n[00:09.00] قلبي ينادي باسمك في الصمت"
  },
  {
    "id": "ne-494",
    "split": "dev",
    "category": "non-english-arabic",
    "expected": "non-english",
    "text": "[00:04.00] قلبي ينادي باسمك في الصمت\n[00:09.00] قلبي ينادي باسمك في الصمت"
  },
  {
    "id": "ne-495",
    "split": "eval",
    "category": "non-english-arabic",
    "expected": "non-english",
    "text": "[00:04.00] الموسيقى تجمعنا تحت النجوم\n[00:09.00] قلبي ينادي باسمك في الصمت"
  },
  {
    "id": "ne-496",
    "split": "dev",
    "category": "non-english-russian",
    "expected": "non-english",
    "text": "[00:04.00] Я люблю тебя под ночным небом\n[00:09.00] Моё сердце поёт о нашей мечте"
  },
  {
    "id": "ne-497",
    "split": "eval",
    "category": "non-english-russian",
    "expected": "non-english",
    "text": "[00:04.00] Звёзды светят над тихим городом\n[00:09.00] Моё сердце поёт о нашей мечте"
  },
  {
    "id": "ne-498",
    "split": "dev",
    "category": "non-english-russian",
    "expected": "non-english",
    "text": "[00:04.00] Моё сердце поёт о нашей мечте\n[00:09.00] Моё сердце поёт о нашей мечте"
  },
  {
    "id": "ne-499",
    "split": "eval",
    "category": "non-english-russian",
    "expected": "non-english",
    "text": "[00:04.00] Ветер приносит воспоминания о лете\n[00:09.00] Моё сердце поёт о нашей мечте"
  },
  {
    "id": "ne-500",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] என்னை மறவாதே என் உயிரே\n[00:09.00] நிலவு வந்து என்னை தொட்டு சென்றது"
  },
  {
    "id": "ne-501",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] காதல் என்பது வானவில் போல\n[00:09.00] நிலவு வந்து என்னை தொட்டு சென்றது"
  },
  {
    "id": "ne-502",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] மழை துளி மண்ணில் விழும் ஓசை\n[00:09.00] நிலவு வந்து என்னை தொட்டு சென்றது"
  },
  {
    "id": "ne-503",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] நிலவு வந்து என்னை தொட்டு சென்றது\n[00:09.00] நிலவு வந்து என்னை தொட்டு சென்றது"
  },
  {
    "id": "ne-504",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] உன் சிரிப்பில் என் உலகம் அடங்கும்\n[00:09.00] நிலவு வந்து என்னை தொட்டு சென்றது"
  },
  {
    "id": "ne-505",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] இரவு முழுவதும் உன் நினைவுகள்\n[00:09.00] நிலவு வந்து என்னை தொட்டு சென்றது"
  },
  {
    "id": "ne-506",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] காற்றோடு பேசும் என் இதயம்\n[00:09.00] நிலவு வந்து என்னை தொட்டு சென்றது"
  },
  {
    "id": "ne-507",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] வானம் எங்கும் உன் முகம் தெரிகிறது\n[00:09.00] நிலவு வந்து என்னை தொட்டு சென்றது"
  },
  {
    "id": "ne-508",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] தனிமையில் வாடும் என் நெஞ்சம்\n[00:09.00] நிலவு வந்து என்னை தொட்டு சென்றது"
  },
  {
    "id": "ne-509",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] இசை போல என் வாழ்வில் வந்தாய்\n[00:09.00] நிலவு வந்து என்னை தொட்டு சென்றது"
  },
  {
    "id": "ne-510",
    "split": "dev",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] கண்கள் இரண்டும் உன்னை தேடுதே\n[00:09.00] நிலவு வந்து என்னை தொட்டு சென்றது"
  },
  {
    "id": "ne-511",
    "split": "eval",
    "category": "non-english-tamil",
    "expected": "non-english",
    "text": "[00:04.00] பூக்கள் மலரும் காலை பொழுதில்\n[00:09.00] நிலவு வந்து என்னை தொட்டு சென்றது"
  },
  {
    "id": "ne-512",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] दिल की धड़कन तुझसे जुड़ी है\n[00:09.00] साँसों में बसी है तेरी खुशबू"
  },
  {
    "id": "ne-513",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] चाँदनी रात में तेरा इंतज़ार है\n[00:09.00] साँसों में बसी है तेरी खुशबू"
  },
  {
    "id": "ne-514",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] मोहब्बत की राह में हम चल पड़े\n[00:09.00] साँसों में बसी है तेरी खुशबू"
  },
  {
    "id": "ne-515",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] साँसों में बसी है तेरी खुशबू\n[00:09.00] साँसों में बसी है तेरी खुशबू"
  },
  {
    "id": "ne-516",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] आँखों के सपने सच हो गए आज\n[00:09.00] साँसों में बसी है तेरी खुशबू"
  },
  {
    "id": "ne-517",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] बारिश की बूंदें गाती हैं गीत\n[00:09.00] साँसों में बसी है तेरी खुशबू"
  },
  {
    "id": "ne-518",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] ज़िंदगी का सफर तेरे साथ सुंदर है\n[00:09.00] साँसों में बसी है तेरी खुशबू"
  },
  {
    "id": "ne-519",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] खामोशी भी अब बात करने लगी\n[00:09.00] साँसों में बसी है तेरी खुशबू"
  },
  {
    "id": "ne-520",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] तेरे बिना ये शहर सूना लगता है\n[00:09.00] साँसों में बसी है तेरी खुशबू"
  },
  {
    "id": "ne-521",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] हवाओं ने फिर तेरा नाम लिया\n[00:09.00] साँसों में बसी है तेरी खुशबू"
  },
  {
    "id": "ne-522",
    "split": "dev",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] रात के साये में दीप जलते हैं\n[00:09.00] साँसों में बसी है तेरी खुशबू"
  },
  {
    "id": "ne-523",
    "split": "eval",
    "category": "non-english-hindi",
    "expected": "non-english",
    "text": "[00:04.00] प्यार का मौसम लौट आया है\n[00:09.00] साँसों में बसी है तेरी खुशबू"
  },
  {
    "id": "ne-524",
    "split": "dev",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] నీ నవ్వులో నా ప్రపంచం ఉంది\n[00:09.00] గాలి పాటలా నీ మాటలు విన్నాను"
  },
  {
    "id": "ne-525",
    "split": "eval",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] వెన్నెల రాత్రిలో నీ జ్ఞాపకాలు\n[00:09.00] గాలి పాటలా నీ మాటలు విన్నాను"
  },
  {
    "id": "ne-526",
    "split": "dev",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] హృదయం నిన్ను మాత్రమే కోరుతోంది\n[00:09.00] గాలి పాటలా నీ మాటలు విన్నాను"
  },
  {
    "id": "ne-527",
    "split": "eval",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] గాలి పాటలా నీ మాటలు విన్నాను\n[00:09.00] గాలి పాటలా నీ మాటలు విన్నాను"
  },
  {
    "id": "ne-528",
    "split": "dev",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] ఆకాశంలో తారలన్నీ నీ కోసమే\n[00:09.00] గాలి పాటలా నీ మాటలు విన్నాను"
  },
  {
    "id": "ne-529",
    "split": "eval",
    "category": "non-english-telugu",
    "expected": "non-english",
    "text": "[00:04.00] ప్రేమ అనేది ఒక మధుర గీతం\n[00:09.00] గాలి పాటలా నీ మాటలు విన్నాను"
  },
  {
    "id": "ne-530",
    "split": "dev",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] നിലാവിന്റെ വെളിച്ചത്തിൽ നിന്റെ ഓർമ്മകൾ\n[00:09.00] കാറ്റേ നീ എന്റെ സന്ദേശം കൊണ്ടുപോകൂ"
  },
  {
    "id": "ne-531",
    "split": "eval",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] മഴത്തുള്ളികൾ പാടുന്ന രാത്രിയിൽ\n[00:09.00] കാറ്റേ നീ എന്റെ സന്ദേശം കൊണ്ടുപോകൂ"
  },
  {
    "id": "ne-532",
    "split": "dev",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] എന്റെ ഹൃദയം നിന്നെ തേടുന്നു\n[00:09.00] കാറ്റേ നീ എന്റെ സന്ദേശം കൊണ്ടുപോകൂ"
  },
  {
    "id": "ne-533",
    "split": "eval",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] കാറ്റേ നീ എന്റെ സന്ദേശം കൊണ്ടുപോകൂ\n[00:09.00] കാറ്റേ നീ എന്റെ സന്ദേശം കൊണ്ടുപോകൂ"
  },
  {
    "id": "ne-534",
    "split": "dev",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] സ്വപ്നങ്ങൾ പൂക്കുന്ന പ്രഭാതത്തിൽ\n[00:09.00] കാറ്റേ നീ എന്റെ സന്ദേശം കൊണ്ടുപോകൂ"
  },
  {
    "id": "ne-535",
    "split": "eval",
    "category": "non-english-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] പ്രണയത്തിന്റെ മധുര സംഗീതം\n[00:09.00] കാറ്റേ നീ എന്റെ സന്ദേശം കൊണ്ടുപോകൂ"
  },
  {
    "id": "ne-536",
    "split": "dev",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ಬೆಳದಿಂಗಳ ರಾತ್ರಿಯಲ್ಲಿ ನಿನ್ನ ನೆನಪು\n[00:09.00] ಕನಸುಗಳ ಲೋಕದಲ್ಲಿ ನಾವು ಇಬ್ಬರು"
  },
  {
    "id": "ne-537",
    "split": "eval",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ನನ್ನ ಹೃದಯದ ಹಾಡು ನಿನಗಾಗಿ\n[00:09.00] ಕನಸುಗಳ ಲೋಕದಲ್ಲಿ ನಾವು ಇಬ್ಬರು"
  },
  {
    "id": "ne-538",
    "split": "dev",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ಮಳೆಯ ಹನಿಯಲ್ಲಿ ಪ್ರೀತಿಯ ಸವಿ\n[00:09.00] ಕನಸುಗಳ ಲೋಕದಲ್ಲಿ ನಾವು ಇಬ್ಬರು"
  },
  {
    "id": "ne-539",
    "split": "eval",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ಕನಸುಗಳ ಲೋಕದಲ್ಲಿ ನಾವು ಇಬ್ಬರು\n[00:09.00] ಕನಸುಗಳ ಲೋಕದಲ್ಲಿ ನಾವು ಇಬ್ಬರು"
  },
  {
    "id": "ne-540",
    "split": "dev",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ಗಾಳಿಯ ಜತೆಗೆ ತೇಲಿ ಬರುವ ಗೀತೆ\n[00:09.00] ಕನಸುಗಳ ಲೋಕದಲ್ಲಿ ನಾವು ಇಬ್ಬರು"
  },
  {
    "id": "ne-541",
    "split": "eval",
    "category": "non-english-kannada",
    "expected": "non-english",
    "text": "[00:04.00] ನಗುವಿನ ಹಿಂದೆ ಅಡಗಿದೆ ಪ್ರೀತಿ\n[00:09.00] ಕನಸುಗಳ ಲೋಕದಲ್ಲಿ ನಾವು ಇಬ್ಬರು"
  },
  {
    "id": "ne-542",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 사랑해 너를 영원히 기억할게\n[00:09.00] 꿈속에서도 너의 목소리가 들려"
  },
  {
    "id": "ne-543",
    "split": "eval",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 오늘 밤 별빛 아래서 춤을 춰요\n[00:09.00] 꿈속에서도 너의 목소리가 들려"
  },
  {
    "id": "ne-544",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 내 손을 잡아줘 떠나지 마요\n[00:09.00] 꿈속에서도 너의 목소리가 들려"
  },
  {
    "id": "ne-545",
    "split": "eval",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 꿈속에서도 너의 목소리가 들려\n[00:09.00] 꿈속에서도 너의 목소리가 들려"
  },
  {
    "id": "ne-546",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 차가운 바람이 불어오는 계절에\n[00:09.00] 꿈속에서도 너의 목소리가 들려"
  },
  {
    "id": "ne-547",
    "split": "eval",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 우리 함께 걸었던 그 거리를 기억해\n[00:09.00] 꿈속에서도 너의 목소리가 들려"
  },
  {
    "id": "ne-548",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 눈물이 흘러도 웃을 수 있어\n[00:09.00] 꿈속에서도 너의 목소리가 들려"
  },
  {
    "id": "ne-549",
    "split": "eval",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 시간이 지나도 변하지 않는 마음\n[00:09.00] 꿈속에서도 너의 목소리가 들려"
  },
  {
    "id": "ne-550",
    "split": "dev",
    "category": "non-english-korean",
    "expected": "non-english",
    "text": "[00:04.00] 어둠 속에서 빛나는 너의 미소\n[00:09.00] 꿈속에서도 너의 목소리가 들려"
  },
  {
    "id": "ne-551",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 君の笑顔をずっと忘れないよ\n[00:09.00] 雨上がりの街に光が差し込む"
  },
  {
    "id": "ne-552",
    "split": "dev",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 夜空の星に願いを込めるんだ\n[00:09.00] 雨上がりの街に光が差し込む"
  },
  {
    "id": "ne-553",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 桜の花びらが風に舞い落ちる\n[00:09.00] 雨上がりの街に光が差し込む"
  },
  {
    "id": "ne-554",
    "split": "dev",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 雨上がりの街に光が差し込む\n[00:09.00] 雨上がりの街に光が差し込む"
  },
  {
    "id": "ne-555",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 心の奥で響く優しいメロディ\n[00:09.00] 雨上がりの街に光が差し込む"
  },
  {
    "id": "ne-556",
    "split": "dev",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 明日へ続く道を手を繋いで歩く\n[00:09.00] 雨上がりの街に光が差し込む"
  },
  {
    "id": "ne-557",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 静かな海辺で波の音を聴いている\n[00:09.00] 雨上がりの街に光が差し込む"
  },
  {
    "id": "ne-558",
    "split": "dev",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 涙の向こうに新しい朝が来る\n[00:09.00] 雨上がりの街に光が差し込む"
  },
  {
    "id": "ne-559",
    "split": "eval",
    "category": "non-english-japanese",
    "expected": "non-english",
    "text": "[00:04.00] 遠い記憶の中で君が笑う\n[00:09.00] 雨上がりの街に光が差し込む"
  },
  {
    "id": "ne-560",
    "split": "dev",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 夜空中最亮的星照亮我的心\n[00:09.00] 月光洒在平静的湖面上闪烁"
  },
  {
    "id": "ne-561",
    "split": "eval",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 微风轻轻吹过寂静的街道\n[00:09.00] 月光洒在平静的湖面上闪烁"
  },
  {
    "id": "ne-562",
    "split": "dev",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 在回忆里寻找你的温柔微笑\n[00:09.00] 月光洒在平静的湖面上闪烁"
  },
  {
    "id": "ne-563",
    "split": "eval",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 月光洒在平静的湖面上闪烁\n[00:09.00] 月光洒在平静的湖面上闪烁"
  },
  {
    "id": "ne-564",
    "split": "dev",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 时光流逝却带不走我的思念\n[00:09.00] 月光洒在平静的湖面上闪烁"
  },
  {
    "id": "ne-565",
    "split": "eval",
    "category": "non-english-chinese",
    "expected": "non-english",
    "text": "[00:04.00] 雨后的彩虹挂在遥远的天边\n[00:09.00] 月光洒在平静的湖面上闪烁"
  },
  {
    "id": "ne-566",
    "split": "dev",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Siempre te quiero en la noche sin final\n[00:09.00] Nunca voy a olvidar tus ojos brillantes"
  },
  {
    "id": "ne-567",
    "split": "eval",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Mi corazon late por tu dulce amor\n[00:09.00] Nunca voy a olvidar tus ojos brillantes"
  },
  {
    "id": "ne-568",
    "split": "dev",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Bailando bajo la luna hasta el amanecer\n[00:09.00] Nunca voy a olvidar tus ojos brillantes"
  },
  {
    "id": "ne-569",
    "split": "eval",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Nunca voy a olvidar tus ojos brillantes\n[00:09.00] Nunca voy a olvidar tus ojos brillantes"
  },
  {
    "id": "ne-570",
    "split": "dev",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Cuando el cielo se llena de estrellas doradas\n[00:09.00] Nunca voy a olvidar tus ojos brillantes"
  },
  {
    "id": "ne-571",
    "split": "eval",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Contigo quiero caminar por todo el mundo\n[00:09.00] Nunca voy a olvidar tus ojos brillantes"
  },
  {
    "id": "ne-572",
    "split": "dev",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] La musica suena fuerte en esta ciudad\n[00:09.00] Nunca voy a olvidar tus ojos brillantes"
  },
  {
    "id": "ne-573",
    "split": "eval",
    "category": "non-english-spanish",
    "expected": "non-english",
    "text": "[00:04.00] Cada momento contigo es un hermoso sueno\n[00:09.00] Nunca voy a olvidar tus ojos brillantes"
  },
  {
    "id": "ne-574",
    "split": "dev",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Je t'aime toujours sous le ciel de Paris\n[00:09.00] Les etoiles brillent sur la mer tranquille"
  },
  {
    "id": "ne-575",
    "split": "eval",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Dans la nuit claire nous dansons ensemble\n[00:09.00] Les etoiles brillent sur la mer tranquille"
  },
  {
    "id": "ne-576",
    "split": "dev",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Mon coeur chante pour toi sans jamais s'arreter\n[00:09.00] Les etoiles brillent sur la mer tranquille"
  },
  {
    "id": "ne-577",
    "split": "eval",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Les etoiles brillent sur la mer tranquille\n[00:09.00] Les etoiles brillent sur la mer tranquille"
  },
  {
    "id": "ne-578",
    "split": "dev",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Pourquoi partir quand le soleil se leve\n[00:09.00] Les etoiles brillent sur la mer tranquille"
  },
  {
    "id": "ne-579",
    "split": "eval",
    "category": "non-english-french",
    "expected": "non-english",
    "text": "[00:04.00] Tout le monde reve d'un amour eternel\n[00:09.00] Les etoiles brillent sur la mer tranquille"
  },
  {
    "id": "mx-580",
    "split": "dev",
    "category": "mixed-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Walking through the rain when the city falls asleep\n[00:08.00] என்னை மறவாதே என் உயிரே\n[00:13.00] Dreaming by the harbor before we lose our way"
  },
  {
    "id": "mx-581",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Driving down the highway until the morning breaks\n[00:08.00] Kaadhal nenjam unnai theduthe iravu\n[00:13.00] Looking through the window underneath the silver sky"
  },
  {
    "id": "mx-582",
    "split": "dev",
    "category": "mixed-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Dancing in the moonlight with a quiet kind of grace\n[00:08.00] மழை துளி மண்ணில் விழும் ஓசை\n[00:13.00] Chasing every sunrise while the radio plays low"
  },
  {
    "id": "mx-583",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Waiting at the station before we lose our way\n[00:08.00] Mazhai kaatru nilavu vaanam azhagu\n[00:13.00] Falling through the silence and I never felt so free"
  },
  {
    "id": "mx-584",
    "split": "dev",
    "category": "mixed-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Watching all the streetlights underneath the silver sky\n[00:08.00] உன் சிரிப்பில் என் உலகம் அடங்கும்\n[00:13.00] Standing in the doorway like a whisper in the wind"
  },
  {
    "id": "mx-585",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Running from the shadows while the radio plays low\n[00:08.00] Sirippu azhagi kanavu thanimai illai\n[00:13.00] Listening to the thunder even though the road is long"
  },
  {
    "id": "mx-586",
    "split": "dev",
    "category": "mixed-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Singing on the rooftop and I never felt so free\n[00:08.00] காற்றோடு பேசும் என் இதயம்\n[00:13.00] Floating on the ocean till the stars begin to fade"
  },
  {
    "id": "mx-587",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Dreaming by the harbor like a whisper in the wind\n[00:08.00] Munbe vaa en anbe uyire poove\n[00:13.00] Climbing up the hillside with your hand inside of mine"
  },
  {
    "id": "mx-588",
    "split": "dev",
    "category": "mixed-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Looking through the window even though the road is long\n[00:08.00] தனிமையில் வாடும் என் நெஞ்சம்\n[00:13.00] Breathing in the midnight in the middle of July"
  },
  {
    "id": "mx-589",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Chasing every sunrise till the stars begin to fade\n[00:08.00] Dil mein pyaar aur ishq ki baarish\n[00:13.00] Hiding from the winter when nobody else is around"
  },
  {
    "id": "mx-590",
    "split": "dev",
    "category": "mixed-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Falling through the silence with your hand inside of mine\n[00:08.00] கண்கள் இரண்டும் உன்னை தேடுதே\n[00:13.00] Searching for the answer as the river meets the sea"
  },
  {
    "id": "mx-591",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Standing in the doorway in the middle of July\n[00:08.00] Khuda jaane kaise intezaar raha hai\n[00:13.00] Holding onto summer through the static and the noise"
  },
  {
    "id": "mx-592",
    "split": "dev",
    "category": "mixed-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Listening to the thunder when nobody else is around\n[00:08.00] दिल की धड़कन तुझसे जुड़ी है\n[00:13.00] Counting every heartbeat in a world that never stops"
  },
  {
    "id": "mx-593",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Floating on the ocean as the river meets the sea\n[00:08.00] Chaand taare subah shaam yaad aate hain\n[00:13.00] Talking to the ceiling when the city falls asleep"
  },
  {
    "id": "mx-594",
    "split": "dev",
    "category": "mixed-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Climbing up the hillside through the static and the noise\n[00:08.00] मोहब्बत की राह में हम चल पड़े\n[00:13.00] Wandering the alley until the morning breaks"
  },
  {
    "id": "mx-595",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Breathing in the midnight in a world that never stops\n[00:08.00] Deewana dil chupke se gaata hai\n[00:13.00] Writing down a memory with a quiet kind of grace"
  },
  {
    "id": "mx-596",
    "split": "dev",
    "category": "mixed-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Hiding from the winter when the city falls asleep\n[00:08.00] आँखों के सपने सच हो गए आज\n[00:13.00] Burning all the letters before we lose our way"
  },
  {
    "id": "mx-597",
    "split": "eval",
    "category": "mixed-rom-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Searching for the answer until the morning breaks\n[00:08.00] Vennela raatri gaali vaana swargam\n[00:13.00] Walking through the rain underneath the silver sky"
  },
  {
    "id": "mx-598",
    "split": "dev",
    "category": "mixed-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Holding onto summer with a quiet kind of grace\n[00:08.00] ज़िंदगी का सफर तेरे साथ सुंदर है\n[00:13.00] Driving down the highway while the radio plays low"
  },
  {
    "id": "mx-599",
    "split": "eval",
    "category": "mixed-rom-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Counting every heartbeat before we lose our way\n[00:08.00] Kalalu paata sangeetam priyatama naku\n[00:13.00] Dancing in the moonlight and I never felt so free"
  },
  {
    "id": "mx-600",
    "split": "dev",
    "category": "mixed-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Talking to the ceiling underneath the silver sky\n[00:08.00] तेरे बिना ये शहर सूना लगता है\n[00:13.00] Waiting at the station like a whisper in the wind"
  },
  {
    "id": "mx-601",
    "split": "eval",
    "category": "mixed-rom-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Wandering the alley while the radio plays low\n[00:08.00] Mazha kaattu nilaavu poovu sangeetham\n[00:13.00] Watching all the streetlights even though the road is long"
  },
  {
    "id": "mx-602",
    "split": "dev",
    "category": "mixed-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Writing down a memory and I never felt so free\n[00:08.00] रात के साये में दीप जलते हैं\n[00:13.00] Running from the shadows till the stars begin to fade"
  },
  {
    "id": "mx-603",
    "split": "eval",
    "category": "mixed-rom-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Burning all the letters like a whisper in the wind\n[00:08.00] Santhosham dukham kannuneer innale naale\n[00:13.00] Singing on the rooftop with your hand inside of mine"
  },
  {
    "id": "mx-604",
    "split": "dev",
    "category": "mixed-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Walking through the rain even though the road is long\n[00:08.00] నీ నవ్వులో నా ప్రపంచం ఉంది\n[00:13.00] Dreaming by the harbor in the middle of July"
  },
  {
    "id": "mx-605",
    "split": "eval",
    "category": "mixed-rom-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Driving down the highway till the stars begin to fade\n[00:08.00] Beladingalu swarga hoovu kanasu haadu\n[00:13.00] Looking through the window when nobody else is around"
  },
  {
    "id": "mx-606",
    "split": "dev",
    "category": "mixed-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Dancing in the moonlight with your hand inside of mine\n[00:08.00] హృదయం నిన్ను మాత్రమే కోరుతోంది\n[00:13.00] Chasing every sunrise as the river meets the sea"
  },
  {
    "id": "mx-607",
    "split": "eval",
    "category": "mixed-rom-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Waiting at the station in the middle of July\n[00:08.00] Helu nodu tumba olleya beku\n[00:13.00] Falling through the silence through the static and the noise"
  },
  {
    "id": "mx-608",
    "split": "dev",
    "category": "mixed-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Watching all the streetlights when nobody else is around\n[00:08.00] ఆకాశంలో తారలన్నీ నీ కోసమే\n[00:13.00] Standing in the doorway in a world that never stops"
  },
  {
    "id": "mx-609",
    "split": "eval",
    "category": "mixed-rom-korean",
    "expected": "mixed",
    "text": "[00:03.00] Running from the shadows as the river meets the sea\n[00:08.00] Oneul bam byeol jigeum bogo sipeo\n[00:13.00] Listening to the thunder when the city falls asleep"
  },
  {
    "id": "mx-610",
    "split": "dev",
    "category": "mixed-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Singing on the rooftop through the static and the noise\n[00:08.00] നിലാവിന്റെ വെളിച്ചത്തിൽ നിന്റെ ഓർമ്മകൾ\n[00:13.00] Floating on the ocean until the morning breaks"
  },
  {
    "id": "mx-611",
    "split": "eval",
    "category": "mixed-rom-korean",
    "expected": "mixed",
    "text": "[00:03.00] Dreaming by the harbor in a world that never stops\n[00:08.00] Nunmul gaseum kkum areumdawo jinjja\n[00:13.00] Climbing up the hillside with a quiet kind of grace"
  },
  {
    "id": "mx-612",
    "split": "dev",
    "category": "mixed-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Looking through the window when the city falls asleep\n[00:08.00] എന്റെ ഹൃദയം നിന്നെ തേടുന്നു\n[00:13.00] Breathing in the midnight before we lose our way"
  },
  {
    "id": "mx-613",
    "split": "eval",
    "category": "mixed-rom-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Chasing every sunrise until the morning breaks\n[00:08.00] Kimi no egao yume sora hikari\n[00:13.00] Hiding from the winter underneath the silver sky"
  },
  {
    "id": "mx-614",
    "split": "dev",
    "category": "mixed-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Falling through the silence with a quiet kind of grace\n[00:08.00] സ്വപ്നങ്ങൾ പൂക്കുന്ന പ്രഭാതത്തിൽ\n[00:13.00] Searching for the answer while the radio plays low"
  },
  {
    "id": "mx-615",
    "split": "eval",
    "category": "mixed-rom-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Standing in the doorway before we lose our way\n[00:08.00] Ashita kinou mirai kaze hana tsuki\n[00:13.00] Holding onto summer and I never felt so free"
  },
  {
    "id": "mx-616",
    "split": "dev",
    "category": "mixed-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Listening to the thunder underneath the silver sky\n[00:08.00] ಬೆಳದಿಂಗಳ ರಾತ್ರಿಯಲ್ಲಿ ನಿನ್ನ ನೆನಪು\n[00:13.00] Counting every heartbeat like a whisper in the wind"
  },
  {
    "id": "mx-617",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Floating on the ocean while the radio plays low\n[00:08.00] Kaadhal nenjam unnai theduthe iravu\n[00:13.00] Talking to the ceiling even though the road is long"
  },
  {
    "id": "mx-618",
    "split": "dev",
    "category": "mixed-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Climbing up the hillside and I never felt so free\n[00:08.00] ಮಳೆಯ ಹನಿಯಲ್ಲಿ ಪ್ರೀತಿಯ ಸವಿ\n[00:13.00] Wandering the alley till the stars begin to fade"
  },
  {
    "id": "mx-619",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Breathing in the midnight like a whisper in the wind\n[00:08.00] Mazhai kaatru nilavu vaanam azhagu\n[00:13.00] Writing down a memory with your hand inside of mine"
  },
  {
    "id": "mx-620",
    "split": "dev",
    "category": "mixed-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Hiding from the winter even though the road is long\n[00:08.00] ಗಾಳಿಯ ಜತೆಗೆ ತೇಲಿ ಬರುವ ಗೀತೆ\n[00:13.00] Burning all the letters in the middle of July"
  },
  {
    "id": "mx-621",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Searching for the answer till the stars begin to fade\n[00:08.00] Sirippu azhagi kanavu thanimai illai\n[00:13.00] Walking through the rain when nobody else is around"
  },
  {
    "id": "mx-622",
    "split": "dev",
    "category": "mixed-korean",
    "expected": "mixed",
    "text": "[00:03.00] Holding onto summer with your hand inside of mine\n[00:08.00] 사랑해 너를 영원히 기억할게\n[00:13.00] Driving down the highway as the river meets the sea"
  },
  {
    "id": "mx-623",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Counting every heartbeat in the middle of July\n[00:08.00] Munbe vaa en anbe uyire poove\n[00:13.00] Dancing in the moonlight through the static and the noise"
  },
  {
    "id": "mx-624",
    "split": "dev",
    "category": "mixed-korean",
    "expected": "mixed",
    "text": "[00:03.00] Talking to the ceiling when nobody else is around\n[00:08.00] 내 손을 잡아줘 떠나지 마요\n[00:13.00] Waiting at the station in a world that never stops"
  },
  {
    "id": "mx-625",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Wandering the alley as the river meets the sea\n[00:08.00] Dil mein pyaar aur ishq ki baarish\n[00:13.00] Watching all the streetlights when the city falls asleep"
  },
  {
    "id": "mx-626",
    "split": "dev",
    "category": "mixed-korean",
    "expected": "mixed",
    "text": "[00:03.00] Writing down a memory through the static and the noise\n[00:08.00] 차가운 바람이 불어오는 계절에\n[00:13.00] Running from the shadows until the morning breaks"
  },
  {
    "id": "mx-627",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Burning all the letters in a world that never stops\n[00:08.00] Khuda jaane kaise intezaar raha hai\n[00:13.00] Singing on the rooftop with a quiet kind of grace"
  },
  {
    "id": "mx-628",
    "split": "dev",
    "category": "mixed-korean",
    "expected": "mixed",
    "text": "[00:03.00] Walking through the rain when the city falls asleep\n[00:08.00] 눈물이 흘러도 웃을 수 있어\n[00:13.00] Dreaming by the harbor before we lose our way"
  },
  {
    "id": "mx-629",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Driving down the highway until the morning breaks\n[00:08.00] Chaand taare subah shaam yaad aate hain\n[00:13.00] Looking through the window underneath the silver sky"
  },
  {
    "id": "mx-630",
    "split": "dev",
    "category": "mixed-korean",
    "expected": "mixed",
    "text": "[00:03.00] Dancing in the moonlight with a quiet kind of grace\n[00:08.00] 어둠 속에서 빛나는 너의 미소\n[00:13.00] Chasing every sunrise while the radio plays low"
  },
  {
    "id": "mx-631",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Waiting at the station before we lose our way\n[00:08.00] Deewana dil chupke se gaata hai\n[00:13.00] Falling through the silence and I never felt so free"
  },
  {
    "id": "mx-632",
    "split": "dev",
    "category": "mixed-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Watching all the streetlights underneath the silver sky\n[00:08.00] 夜空の星に願いを込めるんだ\n[00:13.00] Standing in the doorway like a whisper in the wind"
  },
  {
    "id": "mx-633",
    "split": "eval",
    "category": "mixed-rom-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Running from the shadows while the radio plays low\n[00:08.00] Vennela raatri gaali vaana swargam\n[00:13.00] Listening to the thunder even though the road is long"
  },
  {
    "id": "mx-634",
    "split": "dev",
    "category": "mixed-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Singing on the rooftop and I never felt so free\n[00:08.00] 雨上がりの街に光が差し込む\n[00:13.00] Floating on the ocean till the stars begin to fade"
  },
  {
    "id": "mx-635",
    "split": "eval",
    "category": "mixed-rom-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Dreaming by the harbor like a whisper in the wind\n[00:08.00] Kalalu paata sangeetam priyatama naku\n[00:13.00] Climbing up the hillside with your hand inside of mine"
  },
  {
    "id": "mx-636",
    "split": "dev",
    "category": "mixed-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Looking through the window even though the road is long\n[00:08.00] 明日へ続く道を手を繋いで歩く\n[00:13.00] Breathing in the midnight in the middle of July"
  },
  {
    "id": "mx-637",
    "split": "eval",
    "category": "mixed-rom-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Chasing every sunrise till the stars begin to fade\n[00:08.00] Mazha kaattu nilaavu poovu sangeetham\n[00:13.00] Hiding from the winter when nobody else is around"
  },
  {
    "id": "mx-638",
    "split": "dev",
    "category": "mixed-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Falling through the silence with your hand inside of mine\n[00:08.00] 涙の向こうに新しい朝が来る\n[00:13.00] Searching for the answer as the river meets the sea"
  },
  {
    "id": "mx-639",
    "split": "eval",
    "category": "mixed-rom-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Standing in the doorway in the middle of July\n[00:08.00] Santhosham dukham kannuneer innale naale\n[00:13.00] Holding onto summer through the static and the noise"
  },
  {
    "id": "mx-640",
    "split": "dev",
    "category": "mixed-chinese",
    "expected": "mixed",
    "text": "[00:03.00] Listening to the thunder when nobody else is around\n[00:08.00] 夜空中最亮的星照亮我的心\n[00:13.00] Counting every heartbeat in a world that never stops"
  },
  {
    "id": "mx-641",
    "split": "eval",
    "category": "mixed-rom-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Floating on the ocean as the river meets the sea\n[00:08.00] Beladingalu swarga hoovu kanasu haadu\n[00:13.00] Talking to the ceiling when the city falls asleep"
  },
  {
    "id": "mx-642",
    "split": "dev",
    "category": "mixed-chinese",
    "expected": "mixed",
    "text": "[00:03.00] Climbing up the hillside through the static and the noise\n[00:08.00] 在回忆里寻找你的温柔微笑\n[00:13.00] Wandering the alley until the morning breaks"
  },
  {
    "id": "mx-643",
    "split": "eval",
    "category": "mixed-rom-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Breathing in the midnight in a world that never stops\n[00:08.00] Helu nodu tumba olleya beku\n[00:13.00] Writing down a memory with a quiet kind of grace"
  },
  {
    "id": "mx-644",
    "split": "dev",
    "category": "mixed-chinese",
    "expected": "mixed",
    "text": "[00:03.00] Hiding from the winter when the city falls asleep\n[00:08.00] 时光流逝却带不走我的思念\n[00:13.00] Burning all the letters before we lose our way"
  },
  {
    "id": "mx-645",
    "split": "eval",
    "category": "mixed-rom-korean",
    "expected": "mixed",
    "text": "[00:03.00] Searching for the answer until the morning breaks\n[00:08.00] Oneul bam byeol jigeum bogo sipeo\n[00:13.00] Walking through the rain underneath the silver sky"
  },
  {
    "id": "mx-646",
    "split": "dev",
    "category": "mixed-spanish",
    "expected": "mixed",
    "text": "[00:03.00] Holding onto summer with a quiet kind of grace\n[00:08.00] Siempre te quiero en la noche sin final\n[00:13.00] Driving down the highway while the radio plays low"
  },
  {
    "id": "mx-647",
    "split": "eval",
    "category": "mixed-rom-korean",
    "expected": "mixed",
    "text": "[00:03.00] Counting every heartbeat before we lose our way\n[00:08.00] Nunmul gaseum kkum areumdawo jinjja\n[00:13.00] Dancing in the moonlight and I never felt so free"
  },
  {
    "id": "mx-648",
    "split": "dev",
    "category": "mixed-spanish",
    "expected": "mixed",
    "text": "[00:03.00] Talking to the ceiling underneath the silver sky\n[00:08.00] Bailando bajo la luna hasta el amanecer\n[00:13.00] Waiting at the station like a whisper in the wind"
  },
  {
    "id": "mx-649",
    "split": "eval",
    "category": "mixed-rom-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Wandering the alley while the radio plays low\n[00:08.00] Kimi no egao yume sora hikari\n[00:13.00] Watching all the streetlights even though the road is long"
  },
  {
    "id": "mx-650",
    "split": "dev",
    "category": "mixed-spanish",
    "expected": "mixed",
    "text": "[00:03.00] Writing down a memory and I never felt so free\n[00:08.00] Cuando el cielo se llena de estrellas doradas\n[00:13.00] Running from the shadows till the stars begin to fade"
  },
  {
    "id": "mx-651",
    "split": "eval",
    "category": "mixed-rom-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Burning all the letters like a whisper in the wind\n[00:08.00] Ashita kinou mirai kaze hana tsuki\n[00:13.00] Singing on the rooftop with your hand inside of mine"
  },
  {
    "id": "mx-652",
    "split": "dev",
    "category": "mixed-spanish",
    "expected": "mixed",
    "text": "[00:03.00] Walking through the rain even though the road is long\n[00:08.00] La musica suena fuerte en esta ciudad\n[00:13.00] Dreaming by the harbor in the middle of July"
  },
  {
    "id": "mx-653",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Driving down the highway till the stars begin to fade\n[00:08.00] Kaadhal nenjam unnai theduthe iravu\n[00:13.00] Looking through the window when nobody else is around"
  },
  {
    "id": "mx-654",
    "split": "dev",
    "category": "mixed-french",
    "expected": "mixed",
    "text": "[00:03.00] Dancing in the moonlight with your hand inside of mine\n[00:08.00] Je t'aime toujours sous le ciel de Paris\n[00:13.00] Chasing every sunrise as the river meets the sea"
  },
  {
    "id": "mx-655",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Waiting at the station in the middle of July\n[00:08.00] Mazhai kaatru nilavu vaanam azhagu\n[00:13.00] Falling through the silence through the static and the noise"
  },
  {
    "id": "mx-656",
    "split": "dev",
    "category": "mixed-french",
    "expected": "mixed",
    "text": "[00:03.00] Watching all the streetlights when nobody else is around\n[00:08.00] Mon coeur chante pour toi sans jamais s'arreter\n[00:13.00] Standing in the doorway in a world that never stops"
  },
  {
    "id": "mx-657",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Running from the shadows as the river meets the sea\n[00:08.00] Sirippu azhagi kanavu thanimai illai\n[00:13.00] Listening to the thunder when the city falls asleep"
  },
  {
    "id": "mx-658",
    "split": "dev",
    "category": "mixed-french",
    "expected": "mixed",
    "text": "[00:03.00] Singing on the rooftop through the static and the noise\n[00:08.00] Pourquoi partir quand le soleil se leve\n[00:13.00] Floating on the ocean until the morning breaks"
  },
  {
    "id": "mx-659",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Dreaming by the harbor in a world that never stops\n[00:08.00] Munbe vaa en anbe uyire poove\n[00:13.00] Climbing up the hillside with a quiet kind of grace"
  },
  {
    "id": "mx-660",
    "split": "dev",
    "category": "mixed-german",
    "expected": "mixed",
    "text": "[00:03.00] Looking through the window when the city falls asleep\n[00:08.00] Ich liebe dich durch jede dunkle Nacht\n[00:13.00] Breathing in the midnight before we lose our way"
  },
  {
    "id": "mx-661",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Chasing every sunrise until the morning breaks\n[00:08.00] Dil mein pyaar aur ishq ki baarish\n[00:13.00] Hiding from the winter underneath the silver sky"
  },
  {
    "id": "mx-662",
    "split": "dev",
    "category": "mixed-german",
    "expected": "mixed",
    "text": "[00:03.00] Falling through the silence with a quiet kind of grace\n[00:08.00] Mein Herz schlagt nur fur deine Stimme\n[00:13.00] Searching for the answer while the radio plays low"
  },
  {
    "id": "mx-663",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Standing in the doorway before we lose our way\n[00:08.00] Khuda jaane kaise intezaar raha hai\n[00:13.00] Holding onto summer and I never felt so free"
  },
  {
    "id": "mx-664",
    "split": "dev",
    "category": "mixed-german",
    "expected": "mixed",
    "text": "[00:03.00] Listening to the thunder underneath the silver sky\n[00:08.00] Heute und morgen bleiben wir frei\n[00:13.00] Counting every heartbeat like a whisper in the wind"
  },
  {
    "id": "mx-665",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Floating on the ocean while the radio plays low\n[00:08.00] Chaand taare subah shaam yaad aate hain\n[00:13.00] Talking to the ceiling even though the road is long"
  },
  {
    "id": "mx-666",
    "split": "dev",
    "category": "mixed-portuguese",
    "expected": "mixed",
    "text": "[00:03.00] Climbing up the hillside and I never felt so free\n[00:08.00] Eu quero ficar contigo esta noite inteira\n[00:13.00] Wandering the alley till the stars begin to fade"
  },
  {
    "id": "mx-667",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Breathing in the midnight like a whisper in the wind\n[00:08.00] Deewana dil chupke se gaata hai\n[00:13.00] Writing down a memory with your hand inside of mine"
  },
  {
    "id": "mx-668",
    "split": "dev",
    "category": "mixed-portuguese",
    "expected": "mixed",
    "text": "[00:03.00] Hiding from the winter even though the road is long\n[00:08.00] A lua brilha sobre o mar sereno\n[00:13.00] Burning all the letters in the middle of July"
  },
  {
    "id": "mx-669",
    "split": "eval",
    "category": "mixed-rom-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Searching for the answer till the stars begin to fade\n[00:08.00] Vennela raatri gaali vaana swargam\n[00:13.00] Walking through the rain when nobody else is around"
  },
  {
    "id": "mx-670",
    "split": "dev",
    "category": "mixed-portuguese",
    "expected": "mixed",
    "text": "[00:03.00] Holding onto summer with your hand inside of mine\n[00:08.00] A vida fica mais bela quando cantamos\n[00:13.00] Driving down the highway as the river meets the sea"
  },
  {
    "id": "mx-671",
    "split": "eval",
    "category": "mixed-rom-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Counting every heartbeat in the middle of July\n[00:08.00] Kalalu paata sangeetam priyatama naku\n[00:13.00] Dancing in the moonlight through the static and the noise"
  },
  {
    "id": "mx-672",
    "split": "dev",
    "category": "mixed-arabic",
    "expected": "mixed",
    "text": "[00:03.00] Talking to the ceiling when nobody else is around\n[00:08.00] أحبك في كل لحظة من حياتي\n[00:13.00] Waiting at the station in a world that never stops"
  },
  {
    "id": "mx-673",
    "split": "eval",
    "category": "mixed-rom-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Wandering the alley as the river meets the sea\n[00:08.00] Mazha kaattu nilaavu poovu sangeetham\n[00:13.00] Watching all the streetlights when the city falls asleep"
  },
  {
    "id": "mx-674",
    "split": "dev",
    "category": "mixed-arabic",
    "expected": "mixed",
    "text": "[00:03.00] Writing down a memory through the static and the noise\n[00:08.00] قلبي ينادي باسمك في الصمت\n[00:13.00] Running from the shadows until the morning breaks"
  },
  {
    "id": "mx-675",
    "split": "eval",
    "category": "mixed-rom-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Burning all the letters in a world that never stops\n[00:08.00] Santhosham dukham kannuneer innale naale\n[00:13.00] Singing on the rooftop with a quiet kind of grace"
  },
  {
    "id": "mx-676",
    "split": "dev",
    "category": "mixed-russian",
    "expected": "mixed",
    "text": "[00:03.00] Walking through the rain when the city falls asleep\n[00:08.00] Я люблю тебя под ночным небом\n[00:13.00] Dreaming by the harbor before we lose our way"
  },
  {
    "id": "mx-677",
    "split": "eval",
    "category": "mixed-rom-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Driving down the highway until the morning breaks\n[00:08.00] Beladingalu swarga hoovu kanasu haadu\n[00:13.00] Looking through the window underneath the silver sky"
  },
  {
    "id": "mx-678",
    "split": "dev",
    "category": "mixed-russian",
    "expected": "mixed",
    "text": "[00:03.00] Dancing in the moonlight with a quiet kind of grace\n[00:08.00] Моё сердце поёт о нашей мечте\n[00:13.00] Chasing every sunrise while the radio plays low"
  },
  {
    "id": "mx-679",
    "split": "eval",
    "category": "mixed-rom-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Waiting at the station before we lose our way\n[00:08.00] Helu nodu tumba olleya beku\n[00:13.00] Falling through the silence and I never felt so free"
  },
  {
    "id": "mx-680",
    "split": "dev",
    "category": "mixed-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Watching all the streetlights underneath the silver sky\n[00:08.00] என்னை மறவாதே என் உயிரே\n[00:13.00] Standing in the doorway like a whisper in the wind"
  },
  {
    "id": "mx-681",
    "split": "eval",
    "category": "mixed-rom-korean",
    "expected": "mixed",
    "text": "[00:03.00] Running from the shadows while the radio plays low\n[00:08.00] Oneul bam byeol jigeum bogo sipeo\n[00:13.00] Listening to the thunder even though the road is long"
  },
  {
    "id": "mx-682",
    "split": "dev",
    "category": "mixed-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Singing on the rooftop and I never felt so free\n[00:08.00] மழை துளி மண்ணில் விழும் ஓசை\n[00:13.00] Floating on the ocean till the stars begin to fade"
  },
  {
    "id": "mx-683",
    "split": "eval",
    "category": "mixed-rom-korean",
    "expected": "mixed",
    "text": "[00:03.00] Dreaming by the harbor like a whisper in the wind\n[00:08.00] Nunmul gaseum kkum areumdawo jinjja\n[00:13.00] Climbing up the hillside with your hand inside of mine"
  },
  {
    "id": "mx-684",
    "split": "dev",
    "category": "mixed-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Looking through the window even though the road is long\n[00:08.00] உன் சிரிப்பில் என் உலகம் அடங்கும்\n[00:13.00] Breathing in the midnight in the middle of July"
  },
  {
    "id": "mx-685",
    "split": "eval",
    "category": "mixed-rom-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Chasing every sunrise till the stars begin to fade\n[00:08.00] Kimi no egao yume sora hikari\n[00:13.00] Hiding from the winter when nobody else is around"
  },
  {
    "id": "mx-686",
    "split": "dev",
    "category": "mixed-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Falling through the silence with your hand inside of mine\n[00:08.00] காற்றோடு பேசும் என் இதயம்\n[00:13.00] Searching for the answer as the river meets the sea"
  },
  {
    "id": "mx-687",
    "split": "eval",
    "category": "mixed-rom-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Standing in the doorway in the middle of July\n[00:08.00] Ashita kinou mirai kaze hana tsuki\n[00:13.00] Holding onto summer through the static and the noise"
  },
  {
    "id": "mx-688",
    "split": "dev",
    "category": "mixed-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Listening to the thunder when nobody else is around\n[00:08.00] தனிமையில் வாடும் என் நெஞ்சம்\n[00:13.00] Counting every heartbeat in a world that never stops"
  },
  {
    "id": "mx-689",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Floating on the ocean as the river meets the sea\n[00:08.00] Kaadhal nenjam unnai theduthe iravu\n[00:13.00] Talking to the ceiling when the city falls asleep"
  },
  {
    "id": "mx-690",
    "split": "dev",
    "category": "mixed-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Climbing up the hillside through the static and the noise\n[00:08.00] கண்கள் இரண்டும் உன்னை தேடுதே\n[00:13.00] Wandering the alley until the morning breaks"
  },
  {
    "id": "mx-691",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Breathing in the midnight in a world that never stops\n[00:08.00] Mazhai kaatru nilavu vaanam azhagu\n[00:13.00] Writing down a memory with a quiet kind of grace"
  },
  {
    "id": "mx-692",
    "split": "dev",
    "category": "mixed-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Hiding from the winter when the city falls asleep\n[00:08.00] दिल की धड़कन तुझसे जुड़ी है\n[00:13.00] Burning all the letters before we lose our way"
  },
  {
    "id": "mx-693",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Searching for the answer until the morning breaks\n[00:08.00] Sirippu azhagi kanavu thanimai illai\n[00:13.00] Walking through the rain underneath the silver sky"
  },
  {
    "id": "mx-694",
    "split": "dev",
    "category": "mixed-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Holding onto summer with a quiet kind of grace\n[00:08.00] मोहब्बत की राह में हम चल पड़े\n[00:13.00] Driving down the highway while the radio plays low"
  },
  {
    "id": "mx-695",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Counting every heartbeat before we lose our way\n[00:08.00] Munbe vaa en anbe uyire poove\n[00:13.00] Dancing in the moonlight and I never felt so free"
  },
  {
    "id": "mx-696",
    "split": "dev",
    "category": "mixed-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Talking to the ceiling underneath the silver sky\n[00:08.00] आँखों के सपने सच हो गए आज\n[00:13.00] Waiting at the station like a whisper in the wind"
  },
  {
    "id": "mx-697",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Wandering the alley while the radio plays low\n[00:08.00] Dil mein pyaar aur ishq ki baarish\n[00:13.00] Watching all the streetlights even though the road is long"
  },
  {
    "id": "mx-698",
    "split": "dev",
    "category": "mixed-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Writing down a memory and I never felt so free\n[00:08.00] ज़िंदगी का सफर तेरे साथ सुंदर है\n[00:13.00] Running from the shadows till the stars begin to fade"
  },
  {
    "id": "mx-699",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Burning all the letters like a whisper in the wind\n[00:08.00] Khuda jaane kaise intezaar raha hai\n[00:13.00] Singing on the rooftop with your hand inside of mine"
  },
  {
    "id": "mx-700",
    "split": "dev",
    "category": "mixed-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Walking through the rain even though the road is long\n[00:08.00] तेरे बिना ये शहर सूना लगता है\n[00:13.00] Dreaming by the harbor in the middle of July"
  },
  {
    "id": "mx-701",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Driving down the highway till the stars begin to fade\n[00:08.00] Chaand taare subah shaam yaad aate hain\n[00:13.00] Looking through the window when nobody else is around"
  },
  {
    "id": "mx-702",
    "split": "dev",
    "category": "mixed-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Dancing in the moonlight with your hand inside of mine\n[00:08.00] रात के साये में दीप जलते हैं\n[00:13.00] Chasing every sunrise as the river meets the sea"
  },
  {
    "id": "mx-703",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Waiting at the station in the middle of July\n[00:08.00] Deewana dil chupke se gaata hai\n[00:13.00] Falling through the silence through the static and the noise"
  },
  {
    "id": "mx-704",
    "split": "dev",
    "category": "mixed-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Watching all the streetlights when nobody else is around\n[00:08.00] నీ నవ్వులో నా ప్రపంచం ఉంది\n[00:13.00] Standing in the doorway in a world that never stops"
  },
  {
    "id": "mx-705",
    "split": "eval",
    "category": "mixed-rom-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Running from the shadows as the river meets the sea\n[00:08.00] Vennela raatri gaali vaana swargam\n[00:13.00] Listening to the thunder when the city falls asleep"
  },
  {
    "id": "mx-706",
    "split": "dev",
    "category": "mixed-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Singing on the rooftop through the static and the noise\n[00:08.00] హృదయం నిన్ను మాత్రమే కోరుతోంది\n[00:13.00] Floating on the ocean until the morning breaks"
  },
  {
    "id": "mx-707",
    "split": "eval",
    "category": "mixed-rom-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Dreaming by the harbor in a world that never stops\n[00:08.00] Kalalu paata sangeetam priyatama naku\n[00:13.00] Climbing up the hillside with a quiet kind of grace"
  },
  {
    "id": "mx-708",
    "split": "dev",
    "category": "mixed-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Looking through the window when the city falls asleep\n[00:08.00] ఆకాశంలో తారలన్నీ నీ కోసమే\n[00:13.00] Breathing in the midnight before we lose our way"
  },
  {
    "id": "mx-709",
    "split": "eval",
    "category": "mixed-rom-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Chasing every sunrise until the morning breaks\n[00:08.00] Mazha kaattu nilaavu poovu sangeetham\n[00:13.00] Hiding from the winter underneath the silver sky"
  },
  {
    "id": "mx-710",
    "split": "dev",
    "category": "mixed-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Falling through the silence with a quiet kind of grace\n[00:08.00] നിലാവിന്റെ വെളിച്ചത്തിൽ നിന്റെ ഓർമ്മകൾ\n[00:13.00] Searching for the answer while the radio plays low"
  },
  {
    "id": "mx-711",
    "split": "eval",
    "category": "mixed-rom-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Standing in the doorway before we lose our way\n[00:08.00] Santhosham dukham kannuneer innale naale\n[00:13.00] Holding onto summer and I never felt so free"
  },
  {
    "id": "mx-712",
    "split": "dev",
    "category": "mixed-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Listening to the thunder underneath the silver sky\n[00:08.00] എന്റെ ഹൃദയം നിന്നെ തേടുന്നു\n[00:13.00] Counting every heartbeat like a whisper in the wind"
  },
  {
    "id": "mx-713",
    "split": "eval",
    "category": "mixed-rom-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Floating on the ocean while the radio plays low\n[00:08.00] Beladingalu swarga hoovu kanasu haadu\n[00:13.00] Talking to the ceiling even though the road is long"
  },
  {
    "id": "mx-714",
    "split": "dev",
    "category": "mixed-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Climbing up the hillside and I never felt so free\n[00:08.00] സ്വപ്നങ്ങൾ പൂക്കുന്ന പ്രഭാതത്തിൽ\n[00:13.00] Wandering the alley till the stars begin to fade"
  },
  {
    "id": "mx-715",
    "split": "eval",
    "category": "mixed-rom-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Breathing in the midnight like a whisper in the wind\n[00:08.00] Helu nodu tumba olleya beku\n[00:13.00] Writing down a memory with your hand inside of mine"
  },
  {
    "id": "mx-716",
    "split": "dev",
    "category": "mixed-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Hiding from the winter even though the road is long\n[00:08.00] ಬೆಳದಿಂಗಳ ರಾತ್ರಿಯಲ್ಲಿ ನಿನ್ನ ನೆನಪು\n[00:13.00] Burning all the letters in the middle of July"
  },
  {
    "id": "mx-717",
    "split": "eval",
    "category": "mixed-rom-korean",
    "expected": "mixed",
    "text": "[00:03.00] Searching for the answer till the stars begin to fade\n[00:08.00] Oneul bam byeol jigeum bogo sipeo\n[00:13.00] Walking through the rain when nobody else is around"
  },
  {
    "id": "mx-718",
    "split": "dev",
    "category": "mixed-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Holding onto summer with your hand inside of mine\n[00:08.00] ಮಳೆಯ ಹನಿಯಲ್ಲಿ ಪ್ರೀತಿಯ ಸವಿ\n[00:13.00] Driving down the highway as the river meets the sea"
  },
  {
    "id": "mx-719",
    "split": "eval",
    "category": "mixed-rom-korean",
    "expected": "mixed",
    "text": "[00:03.00] Counting every heartbeat in the middle of July\n[00:08.00] Nunmul gaseum kkum areumdawo jinjja\n[00:13.00] Dancing in the moonlight through the static and the noise"
  },
  {
    "id": "mx-720",
    "split": "dev",
    "category": "mixed-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Talking to the ceiling when nobody else is around\n[00:08.00] ಗಾಳಿಯ ಜತೆಗೆ ತೇಲಿ ಬರುವ ಗೀತೆ\n[00:13.00] Waiting at the station in a world that never stops"
  },
  {
    "id": "mx-721",
    "split": "eval",
    "category": "mixed-rom-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Wandering the alley as the river meets the sea\n[00:08.00] Kimi no egao yume sora hikari\n[00:13.00] Watching all the streetlights when the city falls asleep"
  },
  {
    "id": "mx-722",
    "split": "dev",
    "category": "mixed-korean",
    "expected": "mixed",
    "text": "[00:03.00] Writing down a memory through the static and the noise\n[00:08.00] 사랑해 너를 영원히 기억할게\n[00:13.00] Running from the shadows until the morning breaks"
  },
  {
    "id": "mx-723",
    "split": "eval",
    "category": "mixed-rom-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Burning all the letters in a world that never stops\n[00:08.00] Ashita kinou mirai kaze hana tsuki\n[00:13.00] Singing on the rooftop with a quiet kind of grace"
  },
  {
    "id": "mx-724",
    "split": "dev",
    "category": "mixed-korean",
    "expected": "mixed",
    "text": "[00:03.00] Walking through the rain when the city falls asleep\n[00:08.00] 내 손을 잡아줘 떠나지 마요\n[00:13.00] Dreaming by the harbor before we lose our way"
  },
  {
    "id": "mx-725",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Driving down the highway until the morning breaks\n[00:08.00] Kaadhal nenjam unnai theduthe iravu\n[00:13.00] Looking through the window underneath the silver sky"
  },
  {
    "id": "mx-726",
    "split": "dev",
    "category": "mixed-korean",
    "expected": "mixed",
    "text": "[00:03.00] Dancing in the moonlight with a quiet kind of grace\n[00:08.00] 차가운 바람이 불어오는 계절에\n[00:13.00] Chasing every sunrise while the radio plays low"
  },
  {
    "id": "mx-727",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Waiting at the station before we lose our way\n[00:08.00] Mazhai kaatru nilavu vaanam azhagu\n[00:13.00] Falling through the silence and I never felt so free"
  },
  {
    "id": "mx-728",
    "split": "dev",
    "category": "mixed-korean",
    "expected": "mixed",
    "text": "[00:03.00] Watching all the streetlights underneath the silver sky\n[00:08.00] 눈물이 흘러도 웃을 수 있어\n[00:13.00] Standing in the doorway like a whisper in the wind"
  },
  {
    "id": "mx-729",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Running from the shadows while the radio plays low\n[00:08.00] Sirippu azhagi kanavu thanimai illai\n[00:13.00] Listening to the thunder even though the road is long"
  },
  {
    "id": "mx-730",
    "split": "dev",
    "category": "mixed-korean",
    "expected": "mixed",
    "text": "[00:03.00] Singing on the rooftop and I never felt so free\n[00:08.00] 어둠 속에서 빛나는 너의 미소\n[00:13.00] Floating on the ocean till the stars begin to fade"
  },
  {
    "id": "mx-731",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Dreaming by the harbor like a whisper in the wind\n[00:08.00] Munbe vaa en anbe uyire poove\n[00:13.00] Climbing up the hillside with your hand inside of mine"
  },
  {
    "id": "mx-732",
    "split": "dev",
    "category": "mixed-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Looking through the window even though the road is long\n[00:08.00] 夜空の星に願いを込めるんだ\n[00:13.00] Breathing in the midnight in the middle of July"
  },
  {
    "id": "mx-733",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Chasing every sunrise till the stars begin to fade\n[00:08.00] Dil mein pyaar aur ishq ki baarish\n[00:13.00] Hiding from the winter when nobody else is around"
  },
  {
    "id": "mx-734",
    "split": "dev",
    "category": "mixed-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Falling through the silence with your hand inside of mine\n[00:08.00] 雨上がりの街に光が差し込む\n[00:13.00] Searching for the answer as the river meets the sea"
  },
  {
    "id": "mx-735",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Standing in the doorway in the middle of July\n[00:08.00] Khuda jaane kaise intezaar raha hai\n[00:13.00] Holding onto summer through the static and the noise"
  },
  {
    "id": "mx-736",
    "split": "dev",
    "category": "mixed-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Listening to the thunder when nobody else is around\n[00:08.00] 明日へ続く道を手を繋いで歩く\n[00:13.00] Counting every heartbeat in a world that never stops"
  },
  {
    "id": "mx-737",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Floating on the ocean as the river meets the sea\n[00:08.00] Chaand taare subah shaam yaad aate hain\n[00:13.00] Talking to the ceiling when the city falls asleep"
  },
  {
    "id": "mx-738",
    "split": "dev",
    "category": "mixed-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Climbing up the hillside through the static and the noise\n[00:08.00] 涙の向こうに新しい朝が来る\n[00:13.00] Wandering the alley until the morning breaks"
  },
  {
    "id": "mx-739",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Breathing in the midnight in a world that never stops\n[00:08.00] Deewana dil chupke se gaata hai\n[00:13.00] Writing down a memory with a quiet kind of grace"
  },
  {
    "id": "mx-740",
    "split": "dev",
    "category": "mixed-chinese",
    "expected": "mixed",
    "text": "[00:03.00] Hiding from the winter when the city falls asleep\n[00:08.00] 夜空中最亮的星照亮我的心\n[00:13.00] Burning all the letters before we lose our way"
  },
  {
    "id": "mx-741",
    "split": "eval",
    "category": "mixed-rom-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Searching for the answer until the morning breaks\n[00:08.00] Vennela raatri gaali vaana swargam\n[00:13.00] Walking through the rain underneath the silver sky"
  },
  {
    "id": "mx-742",
    "split": "dev",
    "category": "mixed-chinese",
    "expected": "mixed",
    "text": "[00:03.00] Holding onto summer with a quiet kind of grace\n[00:08.00] 在回忆里寻找你的温柔微笑\n[00:13.00] Driving down the highway while the radio plays low"
  },
  {
    "id": "mx-743",
    "split": "eval",
    "category": "mixed-rom-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Counting every heartbeat before we lose our way\n[00:08.00] Kalalu paata sangeetam priyatama naku\n[00:13.00] Dancing in the moonlight and I never felt so free"
  },
  {
    "id": "mx-744",
    "split": "dev",
    "category": "mixed-chinese",
    "expected": "mixed",
    "text": "[00:03.00] Talking to the ceiling underneath the silver sky\n[00:08.00] 时光流逝却带不走我的思念\n[00:13.00] Waiting at the station like a whisper in the wind"
  },
  {
    "id": "mx-745",
    "split": "eval",
    "category": "mixed-rom-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Wandering the alley while the radio plays low\n[00:08.00] Mazha kaattu nilaavu poovu sangeetham\n[00:13.00] Watching all the streetlights even though the road is long"
  },
  {
    "id": "mx-746",
    "split": "dev",
    "category": "mixed-spanish",
    "expected": "mixed",
    "text": "[00:03.00] Writing down a memory and I never felt so free\n[00:08.00] Siempre te quiero en la noche sin final\n[00:13.00] Running from the shadows till the stars begin to fade"
  },
  {
    "id": "mx-747",
    "split": "eval",
    "category": "mixed-rom-malayalam",
    "expected": "mixed",
    "text": "[00:03.00] Burning all the letters like a whisper in the wind\n[00:08.00] Santhosham dukham kannuneer innale naale\n[00:13.00] Singing on the rooftop with your hand inside of mine"
  },
  {
    "id": "mx-748",
    "split": "dev",
    "category": "mixed-spanish",
    "expected": "mixed",
    "text": "[00:03.00] Walking through the rain even though the road is long\n[00:08.00] Bailando bajo la luna hasta el amanecer\n[00:13.00] Dreaming by the harbor in the middle of July"
  },
  {
    "id": "mx-749",
    "split": "eval",
    "category": "mixed-rom-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Driving down the highway till the stars begin to fade\n[00:08.00] Beladingalu swarga hoovu kanasu haadu\n[00:13.00] Looking through the window when nobody else is around"
  },
  {
    "id": "mx-750",
    "split": "dev",
    "category": "mixed-spanish",
    "expected": "mixed",
    "text": "[00:03.00] Dancing in the moonlight with your hand inside of mine\n[00:08.00] Cuando el cielo se llena de estrellas doradas\n[00:13.00] Chasing every sunrise as the river meets the sea"
  },
  {
    "id": "mx-751",
    "split": "eval",
    "category": "mixed-rom-kannada",
    "expected": "mixed",
    "text": "[00:03.00] Waiting at the station in the middle of July\n[00:08.00] Helu nodu tumba olleya beku\n[00:13.00] Falling through the silence through the static and the noise"
  },
  {
    "id": "mx-752",
    "split": "dev",
    "category": "mixed-spanish",
    "expected": "mixed",
    "text": "[00:03.00] Watching all the streetlights when nobody else is around\n[00:08.00] La musica suena fuerte en esta ciudad\n[00:13.00] Standing in the doorway in a world that never stops"
  },
  {
    "id": "mx-753",
    "split": "eval",
    "category": "mixed-rom-korean",
    "expected": "mixed",
    "text": "[00:03.00] Running from the shadows as the river meets the sea\n[00:08.00] Oneul bam byeol jigeum bogo sipeo\n[00:13.00] Listening to the thunder when the city falls asleep"
  },
  {
    "id": "mx-754",
    "split": "dev",
    "category": "mixed-french",
    "expected": "mixed",
    "text": "[00:03.00] Singing on the rooftop through the static and the noise\n[00:08.00] Je t'aime toujours sous le ciel de Paris\n[00:13.00] Floating on the ocean until the morning breaks"
  },
  {
    "id": "mx-755",
    "split": "eval",
    "category": "mixed-rom-korean",
    "expected": "mixed",
    "text": "[00:03.00] Dreaming by the harbor in a world that never stops\n[00:08.00] Nunmul gaseum kkum areumdawo jinjja\n[00:13.00] Climbing up the hillside with a quiet kind of grace"
  },
  {
    "id": "mx-756",
    "split": "dev",
    "category": "mixed-french",
    "expected": "mixed",
    "text": "[00:03.00] Looking through the window when the city falls asleep\n[00:08.00] Mon coeur chante pour toi sans jamais s'arreter\n[00:13.00] Breathing in the midnight before we lose our way"
  },
  {
    "id": "mx-757",
    "split": "eval",
    "category": "mixed-rom-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Chasing every sunrise until the morning breaks\n[00:08.00] Kimi no egao yume sora hikari\n[00:13.00] Hiding from the winter underneath the silver sky"
  },
  {
    "id": "mx-758",
    "split": "dev",
    "category": "mixed-french",
    "expected": "mixed",
    "text": "[00:03.00] Falling through the silence with a quiet kind of grace\n[00:08.00] Pourquoi partir quand le soleil se leve\n[00:13.00] Searching for the answer while the radio plays low"
  },
  {
    "id": "mx-759",
    "split": "eval",
    "category": "mixed-rom-japanese",
    "expected": "mixed",
    "text": "[00:03.00] Standing in the doorway before we lose our way\n[00:08.00] Ashita kinou mirai kaze hana tsuki\n[00:13.00] Holding onto summer and I never felt so free"
  },
  {
    "id": "mx-760",
    "split": "dev",
    "category": "mixed-german",
    "expected": "mixed",
    "text": "[00:03.00] Listening to the thunder underneath the silver sky\n[00:08.00] Ich liebe dich durch jede dunkle Nacht\n[00:13.00] Counting every heartbeat like a whisper in the wind"
  },
  {
    "id": "mx-761",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Floating on the ocean while the radio plays low\n[00:08.00] Kaadhal nenjam unnai theduthe iravu\n[00:13.00] Talking to the ceiling even though the road is long"
  },
  {
    "id": "mx-762",
    "split": "dev",
    "category": "mixed-german",
    "expected": "mixed",
    "text": "[00:03.00] Climbing up the hillside and I never felt so free\n[00:08.00] Mein Herz schlagt nur fur deine Stimme\n[00:13.00] Wandering the alley till the stars begin to fade"
  },
  {
    "id": "mx-763",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Breathing in the midnight like a whisper in the wind\n[00:08.00] Mazhai kaatru nilavu vaanam azhagu\n[00:13.00] Writing down a memory with your hand inside of mine"
  },
  {
    "id": "mx-764",
    "split": "dev",
    "category": "mixed-german",
    "expected": "mixed",
    "text": "[00:03.00] Hiding from the winter even though the road is long\n[00:08.00] Heute und morgen bleiben wir frei\n[00:13.00] Burning all the letters in the middle of July"
  },
  {
    "id": "mx-765",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Searching for the answer till the stars begin to fade\n[00:08.00] Sirippu azhagi kanavu thanimai illai\n[00:13.00] Walking through the rain when nobody else is around"
  },
  {
    "id": "mx-766",
    "split": "dev",
    "category": "mixed-portuguese",
    "expected": "mixed",
    "text": "[00:03.00] Holding onto summer with your hand inside of mine\n[00:08.00] Eu quero ficar contigo esta noite inteira\n[00:13.00] Driving down the highway as the river meets the sea"
  },
  {
    "id": "mx-767",
    "split": "eval",
    "category": "mixed-rom-tamil",
    "expected": "mixed",
    "text": "[00:03.00] Counting every heartbeat in the middle of July\n[00:08.00] Munbe vaa en anbe uyire poove\n[00:13.00] Dancing in the moonlight through the static and the noise"
  },
  {
    "id": "mx-768",
    "split": "dev",
    "category": "mixed-portuguese",
    "expected": "mixed",
    "text": "[00:03.00] Talking to the ceiling when nobody else is around\n[00:08.00] A lua brilha sobre o mar sereno\n[00:13.00] Waiting at the station in a world that never stops"
  },
  {
    "id": "mx-769",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Wandering the alley as the river meets the sea\n[00:08.00] Dil mein pyaar aur ishq ki baarish\n[00:13.00] Watching all the streetlights when the city falls asleep"
  },
  {
    "id": "mx-770",
    "split": "dev",
    "category": "mixed-portuguese",
    "expected": "mixed",
    "text": "[00:03.00] Writing down a memory through the static and the noise\n[00:08.00] A vida fica mais bela quando cantamos\n[00:13.00] Running from the shadows until the morning breaks"
  },
  {
    "id": "mx-771",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Burning all the letters in a world that never stops\n[00:08.00] Khuda jaane kaise intezaar raha hai\n[00:13.00] Singing on the rooftop with a quiet kind of grace"
  },
  {
    "id": "mx-772",
    "split": "dev",
    "category": "mixed-arabic",
    "expected": "mixed",
    "text": "[00:03.00] Walking through the rain when the city falls asleep\n[00:08.00] أحبك في كل لحظة من حياتي\n[00:13.00] Dreaming by the harbor before we lose our way"
  },
  {
    "id": "mx-773",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Driving down the highway until the morning breaks\n[00:08.00] Chaand taare subah shaam yaad aate hain\n[00:13.00] Looking through the window underneath the silver sky"
  },
  {
    "id": "mx-774",
    "split": "dev",
    "category": "mixed-arabic",
    "expected": "mixed",
    "text": "[00:03.00] Dancing in the moonlight with a quiet kind of grace\n[00:08.00] قلبي ينادي باسمك في الصمت\n[00:13.00] Chasing every sunrise while the radio plays low"
  },
  {
    "id": "mx-775",
    "split": "eval",
    "category": "mixed-rom-hindi",
    "expected": "mixed",
    "text": "[00:03.00] Waiting at the station before we lose our way\n[00:08.00] Deewana dil chupke se gaata hai\n[00:13.00] Falling through the silence and I never felt so free"
  },
  {
    "id": "mx-776",
    "split": "dev",
    "category": "mixed-russian",
    "expected": "mixed",
    "text": "[00:03.00] Watching all the streetlights underneath the silver sky\n[00:08.00] Я люблю тебя под ночным небом\n[00:13.00] Standing in the doorway like a whisper in the wind"
  },
  {
    "id": "mx-777",
    "split": "eval",
    "category": "mixed-rom-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Running from the shadows while the radio plays low\n[00:08.00] Vennela raatri gaali vaana swargam\n[00:13.00] Listening to the thunder even though the road is long"
  },
  {
    "id": "mx-778",
    "split": "dev",
    "category": "mixed-russian",
    "expected": "mixed",
    "text": "[00:03.00] Singing on the rooftop and I never felt so free\n[00:08.00] Моё сердце поёт о нашей мечте\n[00:13.00] Floating on the ocean till the stars begin to fade"
  },
  {
    "id": "mx-779",
    "split": "eval",
    "category": "mixed-rom-telugu",
    "expected": "mixed",
    "text": "[00:03.00] Dreaming by the harbor like a whisper in the wind\n[00:08.00] Kalalu paata sangeetam priyatama naku\n[00:13.00] Climbing up the hillside with your hand inside of mine"
  },
  {
    "id": "rm-780",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Ennai marakkadhe anbe uyire kanmani\n[00:09.00] Kaadhal nenjam unnai theduthe iravu"
  },
  {
    "id": "rm-781",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Kaadhal nenjam unnai theduthe iravu\n[00:09.00] Kaadhal nenjam unnai theduthe iravu"
  },
  {
    "id": "rm-782",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Vaazhkai payanam unakku enakku pothum\n[00:09.00] Kaadhal nenjam unnai theduthe iravu"
  },
  {
    "id": "rm-783",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Mazhai kaatru nilavu vaanam azhagu\n[00:09.00] Kaadhal nenjam unnai theduthe iravu"
  },
  {
    "id": "rm-784",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Nenjamellam un paattu isai thozha\n[00:09.00] Kaadhal nenjam unnai theduthe iravu"
  },
  {
    "id": "rm-785",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Sirippu azhagi kanavu thanimai illai\n[00:09.00] Kaadhal nenjam unnai theduthe iravu"
  },
  {
    "id": "rm-786",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Vaanga ponga sollu paaru nalla naan\n[00:09.00] Kaadhal nenjam unnai theduthe iravu"
  },
  {
    "id": "rm-787",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Munbe vaa en anbe uyire poove\n[00:09.00] Kaadhal nenjam unnai theduthe iravu"
  },
  {
    "id": "rm-788",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Tumhare bina zindagi adhoori hai sanam\n[00:09.00] Dil mein pyaar aur ishq ki baarish"
  },
  {
    "id": "rm-789",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Dil mein pyaar aur ishq ki baarish\n[00:09.00] Dil mein pyaar aur ishq ki baarish"
  },
  {
    "id": "rm-790",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Raat bhar aankhon mein sapna tera hai\n[00:09.00] Dil mein pyaar aur ishq ki baarish"
  },
  {
    "id": "rm-791",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Khuda jaane kaise intezaar raha hai\n[00:09.00] Dil mein pyaar aur ishq ki baarish"
  },
  {
    "id": "rm-792",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Dhadkan saanson mein mohabbat ki khushi\n[00:09.00] Dil mein pyaar aur ishq ki baarish"
  },
  {
    "id": "rm-793",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Chaand taare subah shaam yaad aate hain\n[00:09.00] Dil mein pyaar aur ishq ki baarish"
  },
  {
    "id": "rm-794",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Humse tumse kuch toh wada hua hai\n[00:09.00] Dil mein pyaar aur ishq ki baarish"
  },
  {
    "id": "rm-795",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Deewana dil chupke se gaata hai\n[00:09.00] Dil mein pyaar aur ishq ki baarish"
  },
  {
    "id": "rm-796",
    "split": "dev",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Nenu nuvvu prema hrudayam jeevitam\n[00:09.00] Vennela raatri gaali vaana swargam"
  },
  {
    "id": "rm-797",
    "split": "eval",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Vennela raatri gaali vaana swargam\n[00:09.00] Vennela raatri gaali vaana swargam"
  },
  {
    "id": "rm-798",
    "split": "dev",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Cheppu choodu manchi sneham anandam\n[00:09.00] Vennela raatri gaali vaana swargam"
  },
  {
    "id": "rm-799",
    "split": "eval",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Kalalu paata sangeetam priyatama naku\n[00:09.00] Vennela raatri gaali vaana swargam"
  },
  {
    "id": "rm-800",
    "split": "dev",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Njan ninne pranayam hridayam swapnam\n[00:09.00] Mazha kaattu nilaavu poovu sangeetham"
  },
  {
    "id": "rm-801",
    "split": "eval",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Mazha kaattu nilaavu poovu sangeetham\n[00:09.00] Mazha kaattu nilaavu poovu sangeetham"
  },
  {
    "id": "rm-802",
    "split": "dev",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Raathri pakal parayu nokku mathram\n[00:09.00] Mazha kaattu nilaavu poovu sangeetham"
  },
  {
    "id": "rm-803",
    "split": "eval",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Santhosham dukham kannuneer innale naale\n[00:09.00] Mazha kaattu nilaavu poovu sangeetham"
  },
  {
    "id": "rm-804",
    "split": "dev",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Naanu neenu preethi hrudaya jeevana\n[00:09.00] Beladingalu swarga hoovu kanasu haadu"
  },
  {
    "id": "rm-805",
    "split": "eval",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Beladingalu swarga hoovu kanasu haadu\n[00:09.00] Beladingalu swarga hoovu kanasu haadu"
  },
  {
    "id": "rm-806",
    "split": "dev",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Nanna ninage nanage sneha khushi\n[00:09.00] Beladingalu swarga hoovu kanasu haadu"
  },
  {
    "id": "rm-807",
    "split": "eval",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Helu nodu tumba olleya beku\n[00:09.00] Beladingalu swarga hoovu kanasu haadu"
  },
  {
    "id": "rm-808",
    "split": "dev",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Saranghae neoreul yeongwonhi gieokhalge\n[00:09.00] Oneul bam byeol jigeum bogo sipeo"
  },
  {
    "id": "rm-809",
    "split": "eval",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Oneul bam byeol jigeum bogo sipeo\n[00:09.00] Oneul bam byeol jigeum bogo sipeo"
  },
  {
    "id": "rm-810",
    "split": "dev",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Gajima hajima mianhae gomawo chingu\n[00:09.00] Oneul bam byeol jigeum bogo sipeo"
  },
  {
    "id": "rm-811",
    "split": "eval",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Nunmul gaseum kkum areumdawo jinjja\n[00:09.00] Oneul bam byeol jigeum bogo sipeo"
  },
  {
    "id": "rm-812",
    "split": "dev",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Watashi no kokoro wa anata ni todoku\n[00:09.00] Kimi no egao yume sora hikari"
  },
  {
    "id": "rm-813",
    "split": "eval",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Kimi no egao yume sora hikari\n[00:09.00] Kimi no egao yume sora hikari"
  },
  {
    "id": "rm-814",
    "split": "dev",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Aishiteru daisuki arigatou sayonara\n[00:09.00] Kimi no egao yume sora hikari"
  },
  {
    "id": "rm-815",
    "split": "eval",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Ashita kinou mirai kaze hana tsuki\n[00:09.00] Kimi no egao yume sora hikari"
  },
  {
    "id": "rm-816",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Ennai marakkadhe anbe uyire kanmani\n[00:09.00] Vaazhkai payanam unakku enakku pothum"
  },
  {
    "id": "rm-817",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Kaadhal nenjam unnai theduthe iravu\n[00:09.00] Vaazhkai payanam unakku enakku pothum"
  },
  {
    "id": "rm-818",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Vaazhkai payanam unakku enakku pothum\n[00:09.00] Vaazhkai payanam unakku enakku pothum"
  },
  {
    "id": "rm-819",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Mazhai kaatru nilavu vaanam azhagu\n[00:09.00] Vaazhkai payanam unakku enakku pothum"
  },
  {
    "id": "rm-820",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Nenjamellam un paattu isai thozha\n[00:09.00] Vaazhkai payanam unakku enakku pothum"
  },
  {
    "id": "rm-821",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Sirippu azhagi kanavu thanimai illai\n[00:09.00] Vaazhkai payanam unakku enakku pothum"
  },
  {
    "id": "rm-822",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Vaanga ponga sollu paaru nalla naan\n[00:09.00] Vaazhkai payanam unakku enakku pothum"
  },
  {
    "id": "rm-823",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Munbe vaa en anbe uyire poove\n[00:09.00] Vaazhkai payanam unakku enakku pothum"
  },
  {
    "id": "rm-824",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Tumhare bina zindagi adhoori hai sanam\n[00:09.00] Raat bhar aankhon mein sapna tera hai"
  },
  {
    "id": "rm-825",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Dil mein pyaar aur ishq ki baarish\n[00:09.00] Raat bhar aankhon mein sapna tera hai"
  },
  {
    "id": "rm-826",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Raat bhar aankhon mein sapna tera hai\n[00:09.00] Raat bhar aankhon mein sapna tera hai"
  },
  {
    "id": "rm-827",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Khuda jaane kaise intezaar raha hai\n[00:09.00] Raat bhar aankhon mein sapna tera hai"
  },
  {
    "id": "rm-828",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Dhadkan saanson mein mohabbat ki khushi\n[00:09.00] Raat bhar aankhon mein sapna tera hai"
  },
  {
    "id": "rm-829",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Chaand taare subah shaam yaad aate hain\n[00:09.00] Raat bhar aankhon mein sapna tera hai"
  },
  {
    "id": "rm-830",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Humse tumse kuch toh wada hua hai\n[00:09.00] Raat bhar aankhon mein sapna tera hai"
  },
  {
    "id": "rm-831",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Deewana dil chupke se gaata hai\n[00:09.00] Raat bhar aankhon mein sapna tera hai"
  },
  {
    "id": "rm-832",
    "split": "dev",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Nenu nuvvu prema hrudayam jeevitam\n[00:09.00] Cheppu choodu manchi sneham anandam"
  },
  {
    "id": "rm-833",
    "split": "eval",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Vennela raatri gaali vaana swargam\n[00:09.00] Cheppu choodu manchi sneham anandam"
  },
  {
    "id": "rm-834",
    "split": "dev",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Cheppu choodu manchi sneham anandam\n[00:09.00] Cheppu choodu manchi sneham anandam"
  },
  {
    "id": "rm-835",
    "split": "eval",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Kalalu paata sangeetam priyatama naku\n[00:09.00] Cheppu choodu manchi sneham anandam"
  },
  {
    "id": "rm-836",
    "split": "dev",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Njan ninne pranayam hridayam swapnam\n[00:09.00] Raathri pakal parayu nokku mathram"
  },
  {
    "id": "rm-837",
    "split": "eval",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Mazha kaattu nilaavu poovu sangeetham\n[00:09.00] Raathri pakal parayu nokku mathram"
  },
  {
    "id": "rm-838",
    "split": "dev",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Raathri pakal parayu nokku mathram\n[00:09.00] Raathri pakal parayu nokku mathram"
  },
  {
    "id": "rm-839",
    "split": "eval",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Santhosham dukham kannuneer innale naale\n[00:09.00] Raathri pakal parayu nokku mathram"
  },
  {
    "id": "rm-840",
    "split": "dev",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Naanu neenu preethi hrudaya jeevana\n[00:09.00] Nanna ninage nanage sneha khushi"
  },
  {
    "id": "rm-841",
    "split": "eval",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Beladingalu swarga hoovu kanasu haadu\n[00:09.00] Nanna ninage nanage sneha khushi"
  },
  {
    "id": "rm-842",
    "split": "dev",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Nanna ninage nanage sneha khushi\n[00:09.00] Nanna ninage nanage sneha khushi"
  },
  {
    "id": "rm-843",
    "split": "eval",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Helu nodu tumba olleya beku\n[00:09.00] Nanna ninage nanage sneha khushi"
  },
  {
    "id": "rm-844",
    "split": "dev",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Saranghae neoreul yeongwonhi gieokhalge\n[00:09.00] Gajima hajima mianhae gomawo chingu"
  },
  {
    "id": "rm-845",
    "split": "eval",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Oneul bam byeol jigeum bogo sipeo\n[00:09.00] Gajima hajima mianhae gomawo chingu"
  },
  {
    "id": "rm-846",
    "split": "dev",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Gajima hajima mianhae gomawo chingu\n[00:09.00] Gajima hajima mianhae gomawo chingu"
  },
  {
    "id": "rm-847",
    "split": "eval",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Nunmul gaseum kkum areumdawo jinjja\n[00:09.00] Gajima hajima mianhae gomawo chingu"
  },
  {
    "id": "rm-848",
    "split": "dev",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Watashi no kokoro wa anata ni todoku\n[00:09.00] Aishiteru daisuki arigatou sayonara"
  },
  {
    "id": "rm-849",
    "split": "eval",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Kimi no egao yume sora hikari\n[00:09.00] Aishiteru daisuki arigatou sayonara"
  },
  {
    "id": "rm-850",
    "split": "dev",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Aishiteru daisuki arigatou sayonara\n[00:09.00] Aishiteru daisuki arigatou sayonara"
  },
  {
    "id": "rm-851",
    "split": "eval",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Ashita kinou mirai kaze hana tsuki\n[00:09.00] Aishiteru daisuki arigatou sayonara"
  },
  {
    "id": "rm-852",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Ennai marakkadhe anbe uyire kanmani\n[00:09.00] Mazhai kaatru nilavu vaanam azhagu"
  },
  {
    "id": "rm-853",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Kaadhal nenjam unnai theduthe iravu\n[00:09.00] Mazhai kaatru nilavu vaanam azhagu"
  },
  {
    "id": "rm-854",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Vaazhkai payanam unakku enakku pothum\n[00:09.00] Mazhai kaatru nilavu vaanam azhagu"
  },
  {
    "id": "rm-855",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Mazhai kaatru nilavu vaanam azhagu\n[00:09.00] Mazhai kaatru nilavu vaanam azhagu"
  },
  {
    "id": "rm-856",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Nenjamellam un paattu isai thozha\n[00:09.00] Mazhai kaatru nilavu vaanam azhagu"
  },
  {
    "id": "rm-857",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Sirippu azhagi kanavu thanimai illai\n[00:09.00] Mazhai kaatru nilavu vaanam azhagu"
  },
  {
    "id": "rm-858",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Vaanga ponga sollu paaru nalla naan\n[00:09.00] Mazhai kaatru nilavu vaanam azhagu"
  },
  {
    "id": "rm-859",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Munbe vaa en anbe uyire poove\n[00:09.00] Mazhai kaatru nilavu vaanam azhagu"
  },
  {
    "id": "rm-860",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Tumhare bina zindagi adhoori hai sanam\n[00:09.00] Khuda jaane kaise intezaar raha hai"
  },
  {
    "id": "rm-861",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Dil mein pyaar aur ishq ki baarish\n[00:09.00] Khuda jaane kaise intezaar raha hai"
  },
  {
    "id": "rm-862",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Raat bhar aankhon mein sapna tera hai\n[00:09.00] Khuda jaane kaise intezaar raha hai"
  },
  {
    "id": "rm-863",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Khuda jaane kaise intezaar raha hai\n[00:09.00] Khuda jaane kaise intezaar raha hai"
  },
  {
    "id": "rm-864",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Dhadkan saanson mein mohabbat ki khushi\n[00:09.00] Khuda jaane kaise intezaar raha hai"
  },
  {
    "id": "rm-865",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Chaand taare subah shaam yaad aate hain\n[00:09.00] Khuda jaane kaise intezaar raha hai"
  },
  {
    "id": "rm-866",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Humse tumse kuch toh wada hua hai\n[00:09.00] Khuda jaane kaise intezaar raha hai"
  },
  {
    "id": "rm-867",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Deewana dil chupke se gaata hai\n[00:09.00] Khuda jaane kaise intezaar raha hai"
  },
  {
    "id": "rm-868",
    "split": "dev",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Nenu nuvvu prema hrudayam jeevitam\n[00:09.00] Kalalu paata sangeetam priyatama naku"
  },
  {
    "id": "rm-869",
    "split": "eval",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Vennela raatri gaali vaana swargam\n[00:09.00] Kalalu paata sangeetam priyatama naku"
  },
  {
    "id": "rm-870",
    "split": "dev",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Cheppu choodu manchi sneham anandam\n[00:09.00] Kalalu paata sangeetam priyatama naku"
  },
  {
    "id": "rm-871",
    "split": "eval",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Kalalu paata sangeetam priyatama naku\n[00:09.00] Kalalu paata sangeetam priyatama naku"
  },
  {
    "id": "rm-872",
    "split": "dev",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Njan ninne pranayam hridayam swapnam\n[00:09.00] Santhosham dukham kannuneer innale naale"
  },
  {
    "id": "rm-873",
    "split": "eval",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Mazha kaattu nilaavu poovu sangeetham\n[00:09.00] Santhosham dukham kannuneer innale naale"
  },
  {
    "id": "rm-874",
    "split": "dev",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Raathri pakal parayu nokku mathram\n[00:09.00] Santhosham dukham kannuneer innale naale"
  },
  {
    "id": "rm-875",
    "split": "eval",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Santhosham dukham kannuneer innale naale\n[00:09.00] Santhosham dukham kannuneer innale naale"
  },
  {
    "id": "rm-876",
    "split": "dev",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Naanu neenu preethi hrudaya jeevana\n[00:09.00] Helu nodu tumba olleya beku"
  },
  {
    "id": "rm-877",
    "split": "eval",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Beladingalu swarga hoovu kanasu haadu\n[00:09.00] Helu nodu tumba olleya beku"
  },
  {
    "id": "rm-878",
    "split": "dev",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Nanna ninage nanage sneha khushi\n[00:09.00] Helu nodu tumba olleya beku"
  },
  {
    "id": "rm-879",
    "split": "eval",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Helu nodu tumba olleya beku\n[00:09.00] Helu nodu tumba olleya beku"
  },
  {
    "id": "rm-880",
    "split": "dev",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Saranghae neoreul yeongwonhi gieokhalge\n[00:09.00] Nunmul gaseum kkum areumdawo jinjja"
  },
  {
    "id": "rm-881",
    "split": "eval",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Oneul bam byeol jigeum bogo sipeo\n[00:09.00] Nunmul gaseum kkum areumdawo jinjja"
  },
  {
    "id": "rm-882",
    "split": "dev",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Gajima hajima mianhae gomawo chingu\n[00:09.00] Nunmul gaseum kkum areumdawo jinjja"
  },
  {
    "id": "rm-883",
    "split": "eval",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Nunmul gaseum kkum areumdawo jinjja\n[00:09.00] Nunmul gaseum kkum areumdawo jinjja"
  },
  {
    "id": "rm-884",
    "split": "dev",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Watashi no kokoro wa anata ni todoku\n[00:09.00] Ashita kinou mirai kaze hana tsuki"
  },
  {
    "id": "rm-885",
    "split": "eval",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Kimi no egao yume sora hikari\n[00:09.00] Ashita kinou mirai kaze hana tsuki"
  },
  {
    "id": "rm-886",
    "split": "dev",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Aishiteru daisuki arigatou sayonara\n[00:09.00] Ashita kinou mirai kaze hana tsuki"
  },
  {
    "id": "rm-887",
    "split": "eval",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Ashita kinou mirai kaze hana tsuki\n[00:09.00] Ashita kinou mirai kaze hana tsuki"
  },
  {
    "id": "rm-888",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Ennai marakkadhe anbe uyire kanmani\n[00:09.00] Nenjamellam un paattu isai thozha"
  },
  {
    "id": "rm-889",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Kaadhal nenjam unnai theduthe iravu\n[00:09.00] Nenjamellam un paattu isai thozha"
  },
  {
    "id": "rm-890",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Vaazhkai payanam unakku enakku pothum\n[00:09.00] Nenjamellam un paattu isai thozha"
  },
  {
    "id": "rm-891",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Mazhai kaatru nilavu vaanam azhagu\n[00:09.00] Nenjamellam un paattu isai thozha"
  },
  {
    "id": "rm-892",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Nenjamellam un paattu isai thozha\n[00:09.00] Nenjamellam un paattu isai thozha"
  },
  {
    "id": "rm-893",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Sirippu azhagi kanavu thanimai illai\n[00:09.00] Nenjamellam un paattu isai thozha"
  },
  {
    "id": "rm-894",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Vaanga ponga sollu paaru nalla naan\n[00:09.00] Nenjamellam un paattu isai thozha"
  },
  {
    "id": "rm-895",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Munbe vaa en anbe uyire poove\n[00:09.00] Nenjamellam un paattu isai thozha"
  },
  {
    "id": "rm-896",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Tumhare bina zindagi adhoori hai sanam\n[00:09.00] Dhadkan saanson mein mohabbat ki khushi"
  },
  {
    "id": "rm-897",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Dil mein pyaar aur ishq ki baarish\n[00:09.00] Dhadkan saanson mein mohabbat ki khushi"
  },
  {
    "id": "rm-898",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Raat bhar aankhon mein sapna tera hai\n[00:09.00] Dhadkan saanson mein mohabbat ki khushi"
  },
  {
    "id": "rm-899",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Khuda jaane kaise intezaar raha hai\n[00:09.00] Dhadkan saanson mein mohabbat ki khushi"
  },
  {
    "id": "rm-900",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Dhadkan saanson mein mohabbat ki khushi\n[00:09.00] Dhadkan saanson mein mohabbat ki khushi"
  },
  {
    "id": "rm-901",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Chaand taare subah shaam yaad aate hain\n[00:09.00] Dhadkan saanson mein mohabbat ki khushi"
  },
  {
    "id": "rm-902",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Humse tumse kuch toh wada hua hai\n[00:09.00] Dhadkan saanson mein mohabbat ki khushi"
  },
  {
    "id": "rm-903",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Deewana dil chupke se gaata hai\n[00:09.00] Dhadkan saanson mein mohabbat ki khushi"
  },
  {
    "id": "rm-904",
    "split": "dev",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Nenu nuvvu prema hrudayam jeevitam\n[00:09.00] Nenu nuvvu prema hrudayam jeevitam"
  },
  {
    "id": "rm-905",
    "split": "eval",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Vennela raatri gaali vaana swargam\n[00:09.00] Nenu nuvvu prema hrudayam jeevitam"
  },
  {
    "id": "rm-906",
    "split": "dev",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Cheppu choodu manchi sneham anandam\n[00:09.00] Nenu nuvvu prema hrudayam jeevitam"
  },
  {
    "id": "rm-907",
    "split": "eval",
    "category": "rom-telugu",
    "expected": "non-english",
    "text": "[00:04.00] Kalalu paata sangeetam priyatama naku\n[00:09.00] Nenu nuvvu prema hrudayam jeevitam"
  },
  {
    "id": "rm-908",
    "split": "dev",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Njan ninne pranayam hridayam swapnam\n[00:09.00] Njan ninne pranayam hridayam swapnam"
  },
  {
    "id": "rm-909",
    "split": "eval",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Mazha kaattu nilaavu poovu sangeetham\n[00:09.00] Njan ninne pranayam hridayam swapnam"
  },
  {
    "id": "rm-910",
    "split": "dev",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Raathri pakal parayu nokku mathram\n[00:09.00] Njan ninne pranayam hridayam swapnam"
  },
  {
    "id": "rm-911",
    "split": "eval",
    "category": "rom-malayalam",
    "expected": "non-english",
    "text": "[00:04.00] Santhosham dukham kannuneer innale naale\n[00:09.00] Njan ninne pranayam hridayam swapnam"
  },
  {
    "id": "rm-912",
    "split": "dev",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Naanu neenu preethi hrudaya jeevana\n[00:09.00] Naanu neenu preethi hrudaya jeevana"
  },
  {
    "id": "rm-913",
    "split": "eval",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Beladingalu swarga hoovu kanasu haadu\n[00:09.00] Naanu neenu preethi hrudaya jeevana"
  },
  {
    "id": "rm-914",
    "split": "dev",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Nanna ninage nanage sneha khushi\n[00:09.00] Naanu neenu preethi hrudaya jeevana"
  },
  {
    "id": "rm-915",
    "split": "eval",
    "category": "rom-kannada",
    "expected": "non-english",
    "text": "[00:04.00] Helu nodu tumba olleya beku\n[00:09.00] Naanu neenu preethi hrudaya jeevana"
  },
  {
    "id": "rm-916",
    "split": "dev",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Saranghae neoreul yeongwonhi gieokhalge\n[00:09.00] Saranghae neoreul yeongwonhi gieokhalge"
  },
  {
    "id": "rm-917",
    "split": "eval",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Oneul bam byeol jigeum bogo sipeo\n[00:09.00] Saranghae neoreul yeongwonhi gieokhalge"
  },
  {
    "id": "rm-918",
    "split": "dev",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Gajima hajima mianhae gomawo chingu\n[00:09.00] Saranghae neoreul yeongwonhi gieokhalge"
  },
  {
    "id": "rm-919",
    "split": "eval",
    "category": "rom-korean",
    "expected": "non-english",
    "text": "[00:04.00] Nunmul gaseum kkum areumdawo jinjja\n[00:09.00] Saranghae neoreul yeongwonhi gieokhalge"
  },
  {
    "id": "rm-920",
    "split": "dev",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Watashi no kokoro wa anata ni todoku\n[00:09.00] Watashi no kokoro wa anata ni todoku"
  },
  {
    "id": "rm-921",
    "split": "eval",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Kimi no egao yume sora hikari\n[00:09.00] Watashi no kokoro wa anata ni todoku"
  },
  {
    "id": "rm-922",
    "split": "dev",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Aishiteru daisuki arigatou sayonara\n[00:09.00] Watashi no kokoro wa anata ni todoku"
  },
  {
    "id": "rm-923",
    "split": "eval",
    "category": "rom-japanese",
    "expected": "non-english",
    "text": "[00:04.00] Ashita kinou mirai kaze hana tsuki\n[00:09.00] Watashi no kokoro wa anata ni todoku"
  },
  {
    "id": "rm-924",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Ennai marakkadhe anbe uyire kanmani\n[00:09.00] Sirippu azhagi kanavu thanimai illai"
  },
  {
    "id": "rm-925",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Kaadhal nenjam unnai theduthe iravu\n[00:09.00] Sirippu azhagi kanavu thanimai illai"
  },
  {
    "id": "rm-926",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Vaazhkai payanam unakku enakku pothum\n[00:09.00] Sirippu azhagi kanavu thanimai illai"
  },
  {
    "id": "rm-927",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Mazhai kaatru nilavu vaanam azhagu\n[00:09.00] Sirippu azhagi kanavu thanimai illai"
  },
  {
    "id": "rm-928",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Nenjamellam un paattu isai thozha\n[00:09.00] Sirippu azhagi kanavu thanimai illai"
  },
  {
    "id": "rm-929",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Sirippu azhagi kanavu thanimai illai\n[00:09.00] Sirippu azhagi kanavu thanimai illai"
  },
  {
    "id": "rm-930",
    "split": "dev",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Vaanga ponga sollu paaru nalla naan\n[00:09.00] Sirippu azhagi kanavu thanimai illai"
  },
  {
    "id": "rm-931",
    "split": "eval",
    "category": "rom-tamil",
    "expected": "non-english",
    "text": "[00:04.00] Munbe vaa en anbe uyire poove\n[00:09.00] Sirippu azhagi kanavu thanimai illai"
  },
  {
    "id": "rm-932",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Tumhare bina zindagi adhoori hai sanam\n[00:09.00] Chaand taare subah shaam yaad aate hain"
  },
  {
    "id": "rm-933",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Dil mein pyaar aur ishq ki baarish\n[00:09.00] Chaand taare subah shaam yaad aate hain"
  },
  {
    "id": "rm-934",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Raat bhar aankhon mein sapna tera hai\n[00:09.00] Chaand taare subah shaam yaad aate hain"
  },
  {
    "id": "rm-935",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Khuda jaane kaise intezaar raha hai\n[00:09.00] Chaand taare subah shaam yaad aate hain"
  },
  {
    "id": "rm-936",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Dhadkan saanson mein mohabbat ki khushi\n[00:09.00] Chaand taare subah shaam yaad aate hain"
  },
  {
    "id": "rm-937",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Chaand taare subah shaam yaad aate hain\n[00:09.00] Chaand taare subah shaam yaad aate hain"
  },
  {
    "id": "rm-938",
    "split": "dev",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Humse tumse kuch toh wada hua hai\n[00:09.00] Chaand taare subah shaam yaad aate hain"
  },
  {
    "id": "rm-939",
    "split": "eval",
    "category": "rom-hindi",
    "expected": "non-english",
    "text": "[00:04.00] Deewana dil chupke se gaata hai\n[00:09.00] Chaand taare subah shaam yaad aate hain"
  },
  {
    "id": "am-940",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": ""
  },
  {
    "id": "am-941",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "   "
  },
  {
    "id": "am-942",
    "split": "dev",
    "category": "ambiguous",
    "expected": "instrumental",
    "text": "♪ ♫ ♩"
  },
  {
    "id": "am-943",
    "split": "eval",
    "category": "ambiguous",
    "expected": "instrumental",
    "text": "[Instrumental]"
  },
  {
    "id": "am-944",
    "split": "dev",
    "category": "ambiguous",
    "expected": "instrumental",
    "text": "[Intro]"
  },
  {
    "id": "am-945",
    "split": "eval",
    "category": "ambiguous",
    "expected": "instrumental",
    "text": "[Outro]"
  },
  {
    "id": "am-946",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "la la la la"
  },
  {
    "id": "am-947",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "oh ooh oh"
  },
  {
    "id": "am-948",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "na na na na na"
  },
  {
    "id": "am-949",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "zqxw vbnm kljh"
  },
  {
    "id": "am-950",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "qwerty asdfgh zxcvbn"
  },
  {
    "id": "am-951",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "12345 67890"
  },
  {
    "id": "am-952",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "x y z q w"
  },
  {
    "id": "am-953",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "blorp fnord snargle"
  },
  {
    "id": "am-954",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "hmm mmm yeah"
  },
  {
    "id": "am-955",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "uh huh ayy"
  },
  {
    "id": "am-956",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "doo wop sha"
  },
  {
    "id": "am-957",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "123 456"
  },
  {
    "id": "am-958",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "--- *** ---"
  },
  {
    "id": "am-959",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "a b c d"
  },
  {
    "id": "am-960",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:02.00] qxz20 vbn6 kjl0"
  },
  {
    "id": "am-961",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:03.00] qxz21 vbn0 kjl1"
  },
  {
    "id": "am-962",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:04.00] qxz22 vbn1 kjl2"
  },
  {
    "id": "am-963",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:05.00] qxz23 vbn2 kjl3"
  },
  {
    "id": "am-964",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:06.00] qxz24 vbn3 kjl4"
  },
  {
    "id": "am-965",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:07.00] qxz25 vbn4 kjl0"
  },
  {
    "id": "am-966",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:08.00] qxz26 vbn5 kjl1"
  },
  {
    "id": "am-967",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:00.00] qxz27 vbn6 kjl2"
  },
  {
    "id": "am-968",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:01.00] qxz28 vbn0 kjl3"
  },
  {
    "id": "am-969",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:02.00] qxz29 vbn1 kjl4"
  },
  {
    "id": "am-970",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:03.00] qxz30 vbn2 kjl0"
  },
  {
    "id": "am-971",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:04.00] qxz31 vbn3 kjl1"
  },
  {
    "id": "am-972",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:05.00] qxz32 vbn4 kjl2"
  },
  {
    "id": "am-973",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:06.00] qxz33 vbn5 kjl3"
  },
  {
    "id": "am-974",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:07.00] qxz34 vbn6 kjl4"
  },
  {
    "id": "am-975",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:08.00] qxz35 vbn0 kjl0"
  },
  {
    "id": "am-976",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:00.00] qxz36 vbn1 kjl1"
  },
  {
    "id": "am-977",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:01.00] qxz37 vbn2 kjl2"
  },
  {
    "id": "am-978",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:02.00] qxz38 vbn3 kjl3"
  },
  {
    "id": "am-979",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:03.00] qxz39 vbn4 kjl4"
  },
  {
    "id": "am-980",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:04.00] qxz40 vbn5 kjl0"
  },
  {
    "id": "am-981",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:05.00] qxz41 vbn6 kjl1"
  },
  {
    "id": "am-982",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:06.00] qxz42 vbn0 kjl2"
  },
  {
    "id": "am-983",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:07.00] qxz43 vbn1 kjl3"
  },
  {
    "id": "am-984",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:08.00] qxz44 vbn2 kjl4"
  },
  {
    "id": "am-985",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:00.00] qxz45 vbn3 kjl0"
  },
  {
    "id": "am-986",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:01.00] qxz46 vbn4 kjl1"
  },
  {
    "id": "am-987",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:02.00] qxz47 vbn5 kjl2"
  },
  {
    "id": "am-988",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:03.00] qxz48 vbn6 kjl3"
  },
  {
    "id": "am-989",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:04.00] qxz49 vbn0 kjl4"
  },
  {
    "id": "am-990",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:05.00] qxz50 vbn1 kjl0"
  },
  {
    "id": "am-991",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:06.00] qxz51 vbn2 kjl1"
  },
  {
    "id": "am-992",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:07.00] qxz52 vbn3 kjl2"
  },
  {
    "id": "am-993",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:08.00] qxz53 vbn4 kjl3"
  },
  {
    "id": "am-994",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:00.00] qxz54 vbn5 kjl4"
  },
  {
    "id": "am-995",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:01.00] qxz55 vbn6 kjl0"
  },
  {
    "id": "am-996",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:02.00] qxz56 vbn0 kjl1"
  },
  {
    "id": "am-997",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:03.00] qxz57 vbn1 kjl2"
  },
  {
    "id": "am-998",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:04.00] qxz58 vbn2 kjl3"
  },
  {
    "id": "am-999",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:05.00] qxz59 vbn3 kjl4"
  },
  {
    "id": "am-1000",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:06.00] qxz60 vbn4 kjl0"
  },
  {
    "id": "am-1001",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:07.00] qxz61 vbn5 kjl1"
  },
  {
    "id": "am-1002",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:08.00] qxz62 vbn6 kjl2"
  },
  {
    "id": "am-1003",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:00.00] qxz63 vbn0 kjl3"
  },
  {
    "id": "am-1004",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:01.00] qxz64 vbn1 kjl4"
  },
  {
    "id": "am-1005",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:02.00] qxz65 vbn2 kjl0"
  },
  {
    "id": "am-1006",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:03.00] qxz66 vbn3 kjl1"
  },
  {
    "id": "am-1007",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:04.00] qxz67 vbn4 kjl2"
  },
  {
    "id": "am-1008",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:05.00] qxz68 vbn5 kjl3"
  },
  {
    "id": "am-1009",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:06.00] qxz69 vbn6 kjl4"
  },
  {
    "id": "am-1010",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:07.00] qxz70 vbn0 kjl0"
  },
  {
    "id": "am-1011",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:08.00] qxz71 vbn1 kjl1"
  },
  {
    "id": "am-1012",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:00.00] qxz72 vbn2 kjl2"
  },
  {
    "id": "am-1013",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:01.00] qxz73 vbn3 kjl3"
  },
  {
    "id": "am-1014",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:02.00] qxz74 vbn4 kjl4"
  },
  {
    "id": "am-1015",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:03.00] qxz75 vbn5 kjl0"
  },
  {
    "id": "am-1016",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:04.00] qxz76 vbn6 kjl1"
  },
  {
    "id": "am-1017",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:05.00] qxz77 vbn0 kjl2"
  },
  {
    "id": "am-1018",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:06.00] qxz78 vbn1 kjl3"
  },
  {
    "id": "am-1019",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:07.00] qxz79 vbn2 kjl4"
  },
  {
    "id": "am-1020",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:08.00] qxz80 vbn3 kjl0"
  },
  {
    "id": "am-1021",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:00.00] qxz81 vbn4 kjl1"
  },
  {
    "id": "am-1022",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:01.00] qxz82 vbn5 kjl2"
  },
  {
    "id": "am-1023",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:02.00] qxz83 vbn6 kjl3"
  },
  {
    "id": "am-1024",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:03.00] qxz84 vbn0 kjl4"
  },
  {
    "id": "am-1025",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:04.00] qxz85 vbn1 kjl0"
  },
  {
    "id": "am-1026",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:05.00] qxz86 vbn2 kjl1"
  },
  {
    "id": "am-1027",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:06.00] qxz87 vbn3 kjl2"
  },
  {
    "id": "am-1028",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:07.00] qxz88 vbn4 kjl3"
  },
  {
    "id": "am-1029",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:08.00] qxz89 vbn5 kjl4"
  },
  {
    "id": "am-1030",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:00.00] qxz90 vbn6 kjl0"
  },
  {
    "id": "am-1031",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:01.00] qxz91 vbn0 kjl1"
  },
  {
    "id": "am-1032",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:02.00] qxz92 vbn1 kjl2"
  },
  {
    "id": "am-1033",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:03.00] qxz93 vbn2 kjl3"
  },
  {
    "id": "am-1034",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:04.00] qxz94 vbn3 kjl4"
  },
  {
    "id": "am-1035",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:05.00] qxz95 vbn4 kjl0"
  },
  {
    "id": "am-1036",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:06.00] qxz96 vbn5 kjl1"
  },
  {
    "id": "am-1037",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:07.00] qxz97 vbn6 kjl2"
  },
  {
    "id": "am-1038",
    "split": "dev",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:08.00] qxz98 vbn0 kjl3"
  },
  {
    "id": "am-1039",
    "split": "eval",
    "category": "ambiguous",
    "expected": "unknown",
    "text": "[00:00.00] qxz99 vbn1 kjl4"
  }
];
