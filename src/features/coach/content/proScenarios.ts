import type { SituationDrill } from '../types';

/**
 * Pro mode bank: advanced and immortal scenarios. These are deliberately
 * information-limited and have no beginner-friendly single answer.
 */
export const PRO_SCENARIOS: SituationDrill[] = [
  {
    id: 'pro-lane-swap-3',
    familyId: 'pro-lane-swap',
    title: 'Lane swap read at the start',
    category: 'laning',
    difficulty: 'advanced',
    position: 'offlane',
    minute: 3,
    level: 3,
    heroName: 'Underlord',
    heroSlug: 'underlord',
    allies: ['Terrorblade', 'Puck', 'Crystal Maiden', 'Tusk'],
    enemies: ['Ursa', 'Lina', 'Earthshaker', 'Witch Doctor', 'Beastmaster'],
    items: ['Ring of Basilius', 'Boots of Speed', 'Magic Stick'],
    gold: 480,
    teamState:
      'The enemy Ursa lane is a 2v2 against you and Tusk. Your Terrorblade is 1v2 bottom against Beastmaster and Witch Doctor. Mid is even.',
    mapState:
      'The enemy used their first wave to pull their safe lane. At minute 3 the enemy offlane has not shown; Earthshaker is missing.',
    objective:
      'Your carry is losing the lane matchup. Decide whether to swap lanes, hold, or change the support assignment.',
    prompt: 'What is the highest-value adjustment?',
    options: [
      {
        id: 'swap-carry',
        label: 'Swap with Terrorblade: move him to your lane and take the 1v2 against Beastmaster',
        quality: 'best',
        score: 9,
        reasoning:
          'Terrorblade cannot lane against Beastmaster + Witch Doctor, but he can lane against Ursa with Tusk. Underlord is one of the few offlaners who can survive a 1v2 and still farm with Firestorm. The swap fixes the worse matchup without losing the better one.',
        consequence:
          'TB gets a playable lane, you get solo XP and safe farm, and the enemy safe lane is no longer free.',
        read: 9,
        risk: 8,
        timing: 8,
        teamplay: 9,
      },
      {
        id: 'hold-lane',
        label: 'Hold the lanes and ask Tusk to rotate bottom more often',
        quality: 'solid',
        score: 6,
        reasoning:
          'Rotations help, but they do not fix a lane where your carry is outmatched. Tusk leaving your lane exposes you to Ursa. It is a patch, not a solution.',
        consequence: 'The bottom lane stabilises slightly; the top lane becomes a coin flip.',
        read: 6,
        risk: 6,
        timing: 6,
        teamplay: 7,
      },
      {
        id: 'trilane',
        label: 'Send Crystal Maiden bottom for a trilane against Beastmaster',
        quality: 'risky',
        score: 4,
        reasoning:
          'A trilane against Beastmaster fixes the carry lane but leaves you alone against Ursa + a support. You also lose mid pressure from CM. It trades one problem for a bigger one.',
        consequence: 'Bottom improves, your lane collapses, and Ursa gets free farm.',
        read: 4,
        risk: 4,
        timing: 6,
        teamplay: 6,
      },
      {
        id: 'abandon',
        label: 'Abandon the offlane and jungle from minute 3',
        quality: 'wrong',
        score: 2,
        reasoning:
          'At minute 3 the jungle is not a viable source of XP and gold. Leaving gives the enemy a free tower and removes your only presence on that side of the map.',
        consequence: 'The enemy takes your T1 early and snowballs the map.',
        read: 2,
        risk: 3,
        timing: 2,
        teamplay: 3,
      },
    ],
    keyPoints: [
      { label: 'Swaps the carry to the better matchup, not just the support', patterns: ['swap', 'свап', 'сменить лейн', 'террорблэйд'] },
      { label: 'Uses Underlord\u2019s ability to survive a 1v2', patterns: ['underlord', 'соло', 'firestorm', 'выжить'] },
      { label: 'Protects the carry\u2019s lane as the main win condition', patterns: ['carry', 'керри', 'tb', 'победы'] },
      { label: 'Avoids losing both lanes to fix one', patterns: ['both', 'оба', 'не потерять'] },
    ],
    traps: [
      { label: 'Fixes one lane by breaking another', patterns: ['трилейн', 'trilane', 'cm bottom'], penalty: 1 },
      { label: 'Abandons the lane at minute 3', patterns: ['лес с 3', 'jungle at 3'], penalty: 1.5 },
    ],
    coachNote:
      'Lane swaps are about matchups, not about who is losing. Move the hero that gains the most.',
  },
  {
    id: 'pro-info-nyx-31',
    familyId: 'pro-information',
    title: 'Acting without vision',
    category: 'vision',
    difficulty: 'immortal',
    position: 'soft_support',
    minute: 31,
    level: 17,
    heroName: 'Nyx Assassin',
    heroSlug: 'nyx-assassin',
    allies: ['Phantom Assassin', 'Puck', 'Mars', 'Warlock'],
    enemies: ['Terrorblade', 'Storm Spirit', 'Tidehunter', 'Lion', 'Hoodwink'],
    items: ['Blink Dagger', 'Aghanim\u2019s Scepter', 'Arcane Boots', 'Force Staff'],
    gold: 1100,
    teamState:
      'The game is even. Roshan is up. The enemy has been missing for 40 seconds and your team has no observer at the pit.',
    mapState:
      'Your team has vision of your own jungle only. Two enemy heroes showed bottom, three are missing. The Rosh pit is dark.',
    objective:
      'Your team needs to know whether the enemy is doing Roshan before committing to a fight or an objective.',
    prompt: 'How do you get the information?',
    options: [
      {
        id: 'smoke-check',
        label: 'Smoke with Mars, approach the pit from the enemy side, and use Vendetta to scout before committing',
        quality: 'best',
        score: 9,
        reasoning:
          'You have exactly one hero built to walk into dark space and come back with information. Smoking denies their observers, Vendetta gives vision and escape, and Mars provides a body if the scouting turns into a fight. You commit only after the read.',
        consequence:
          'You learn whether Rosh is being taken, and either contest with numbers or take the opposite objective.',
        read: 9,
        risk: 8,
        timing: 9,
        teamplay: 8,
      },
      {
        id: 'walk-in',
        label: 'Walk to the Rosh pit alone and check with Vendetta',
        quality: 'solid',
        score: 6,
        reasoning:
          'Nyx is the right hero for the job, but walking in without smoke against a Tidehunter who can blink-Ravage means you might not come back. It works when the enemy is careless.',
        consequence: 'You either get the read or feed the enemy the information advantage back.',
        read: 6,
        risk: 5,
        timing: 7,
        teamplay: 6,
      },
      {
        id: 'wait-carry',
        label: 'Wait for Phantom Assassin to finish her item before checking',
        quality: 'risky',
        score: 4,
        reasoning:
          'Waiting gives the enemy the objective for free. Information has a shelf life; the Rosh timer does not wait for your carry.',
        consequence: 'The enemy takes Rosh uncontested and pushes with Aegis.',
        read: 4,
        risk: 6,
        timing: 2,
        teamplay: 5,
      },
      {
        id: 'assume',
        label: 'Assume they are not doing Rosh and take the bottom T2 instead',
        quality: 'wrong',
        score: 2,
        reasoning:
          'Acting on an assumption against a lineup with a free Roshan window is how even games become losses. You do not need certainty; you need a read.',
        consequence: 'They take Rosh, you take a tower, and the next fight is played with Aegis against you.',
        read: 2,
        risk: 3,
        timing: 4,
        teamplay: 4,
      },
    ],
    keyPoints: [
      { label: 'Uses smoke to enter dark space safely', patterns: ['smoke', 'смоук', 'невидим', 'vision'] },
      { label: 'Uses Vendetta for vision and escape', patterns: ['vendetta', 'вендетт', 'scout', 'разведк'] },
      { label: 'Brings a partner instead of scouting alone', patterns: ['with mars', 'вместе', 'partner', 'напарник'] },
      { label: 'Commits only after the information', patterns: ['after', 'после', 'commit', 'решить'] },
    ],
    traps: [
      { label: 'Assumes the enemy is not at Rosh', patterns: ['наверное не', 'assume', 'думаю не'], penalty: 1.5 },
      { label: 'Solo-faces a potential Ravage', patterns: ['один в', 'alone into'], penalty: 1 },
    ],
    coachNote:
      'You do not need full information. You need enough to choose an objective. Buy that, not certainty.',
  },
  {
    id: 'pro-trade-t2-27',
    familyId: 'pro-objective-trade',
    title: 'Trading towers for Roshan',
    category: 'decision_making',
    difficulty: 'advanced',
    position: 'offlane',
    minute: 27,
    level: 19,
    heroName: 'Beastmaster',
    heroSlug: 'beastmaster',
    allies: ['Medusa', 'Void Spirit', 'Warlock', 'Earthshaker'],
    enemies: ['Tinker', 'Tidehunter', 'Lion', 'Spectre', 'Hoodwink'],
    items: ['Helm of the Dominator', 'Phase Boots', 'Aghanim\u2019s Scepter', 'Black King Bar'],
    gold: 2200,
    teamState:
      'The enemy is doing Roshan. Your team is at their T2 bottom with a full creep wave and no enemy heroes nearby.',
    mapState:
      'Enemy Rosh pit is warded by them. Your team has vision of two enemy heroes bottom-side jungle. Roshan has been alive for ~40 seconds.',
    objective:
      'You can either contest Rosh from a bad angle or take the T2 and force them to respond.',
    prompt: 'What is the right trade?',
    options: [
      {
        id: 'take-t2',
        label: 'Take the T2 bottom immediately, then rotate toward Rosh to catch them as they leave the pit',
        quality: 'best',
        score: 9,
        reasoning:
          'Contesting a Rosh they have already started, from their side of the map, is the fight they want. A guaranteed T2 plus a rotation toward their exit turns their objective into a race they lose. The tower is permanent; Rosh is temporary.',
        consequence:
          'You take the T2, they either abandon Rosh or walk out into your setup with Aegis and no towers behind them.',
        read: 9,
        risk: 9,
        timing: 9,
        teamplay: 8,
      },
      {
        id: 'contest-pit',
        label: 'Smoke and contest the Rosh pit directly',
        quality: 'solid',
        score: 6,
        reasoning:
          'Contesting is legitimate if you have the fight, but they are already inside with vision and Tidehunter is the best pit-fight hero in the game. You would be fighting their best fight for a temporary objective.',
        consequence: 'A coin-flip fight inside their vision.',
        read: 6,
        risk: 4,
        timing: 6,
        teamplay: 7,
      },
      {
        id: 'recall',
        label: 'Recall to base and defend the next wave',
        quality: 'risky',
        score: 3,
        reasoning:
          'Recalling gives up both the tower and the Rosh window. You cannot defend a tower you are not pushing and you cannot stop a Rosh you are not near.',
        consequence: 'The enemy gets Rosh and keeps the T2; you lose both sides of the trade.',
        read: 3,
        risk: 5,
        timing: 2,
        teamplay: 4,
      },
      {
        id: 'farm',
        label: 'Farm the enemy jungle while the team decides',
        quality: 'wrong',
        score: 2,
        reasoning:
          'Farming dark enemy jungle while the enemy is doing Rosh is how you get collapsed on. It is neither an objective nor pressure.',
        consequence: 'You get caught, the team loses a hero for free, and Rosh is uncontested.',
        read: 2,
        risk: 2,
        timing: 3,
        teamplay: 2,
      },
    ],
    keyPoints: [
      { label: 'Takes the guaranteed objective instead of the coin-flip fight', patterns: ['t2', 'tower', 'башн', 'guaranteed', 'гарант'] },
      { label: 'Rotates to their exit after the Rosh', patterns: ['exit', 'выход', 'after rosh', 'после роша'] },
      { label: 'Compares permanent towers to temporary Aegis', patterns: ['permanent', 'постоян', 'temporary', 'времен'] },
      { label: 'Avoids fighting Tidehunter in the pit', patterns: ['tide', 'pиit', 'пит', 'их фајт'] },
    ],
    traps: [
      { label: 'Contests Rosh in the enemy\u2019s vision', patterns: ['contest pit', 'в пит', 'залет в рош'], penalty: 1.5 },
      { label: 'Recalls while both objectives are available', patterns: ['recall', 'в базу', 'tp base'], penalty: 1 },
    ],
    coachNote:
      'Every Roshan is a clock. Ask what your team can take while theirs is busy.',
  },
  {
    id: 'pro-fight-treant-44',
    familyId: 'pro-fight-shape',
    title: 'Fight shape in a late-game pit fight',
    category: 'positioning',
    difficulty: 'immortal',
    position: 'hard_support',
    minute: 44,
    level: 24,
    heroName: 'Treant Protector',
    heroSlug: 'treant-protector',
    allies: ['Faceless Void', 'Invoker', 'Mars', 'Warlock'],
    enemies: ['Terrorblade', 'Storm Spirit', 'Earthshaker', 'Lion', 'Hoodwink'],
    items: ['Blink Dagger', 'Aghanim\u2019s Scepter', 'Guardian Greaves', 'Aghanim\u2019s Shard', 'Force Staff'],
    gold: 2400,
    teamState:
      'Both teams are full build. Your Void has Chrono. The enemy Earthshaker has Blink + Aghanim\u2019s Scepter and is waiting for your team to group.',
    mapState:
      'The fight is forming at the Rosh pit. Your team is grouped; the enemy front line is spread, supports behind.',
    objective:
      'Win the fight with your ultimate while denying Echo Slam value.',
    prompt: 'How do you position and use Overgrowth?',
    options: [
      {
        id: 'hold-ult-spread',
        label: 'Stay behind the pit wall, keep the team spread, and Overgrowth only after Earthshaker commits',
        quality: 'best',
        score: 9,
        reasoning:
          'Treant\u2019s ult is a fight-ending tool only if it lands after the enemy commits. Holding it forces Earthshaker to blink into an uncertain fight, and Overgrowth after the Echo Slam stops the follow-up damage. Living Armor on the first frontliner keeps the formation alive.',
        consequence:
          'Echo Slam hits one hero, your ult locks their follow-up, and Void gets a clean Chrono on the backline.',
        read: 9,
        risk: 9,
        timing: 9,
        teamplay: 9,
      },
      {
        id: 'blink-first',
        label: 'Blink in first and Overgrowth three heroes to start the fight',
        quality: 'solid',
        score: 6,
        reasoning:
          'A three-hero Overgrowth is strong, but if Earthshaker is not caught, he Echo Slams your grouped team during the follow-up. Treant is also the hero who cannot reposition after blinking in.',
        consequence: 'Either a clean wipe or a lost fight to Echo Slam.',
        read: 6,
        risk: 5,
        timing: 7,
        teamplay: 7,
      },
      {
        id: 'save-void',
        label: 'Stay with Void and save Overgrowth for whoever jumps him',
        quality: 'risky',
        score: 4,
        reasoning:
          'Protecting Void is right, but Treant\u2019s ult is an area tool, not a single-target save. Keeping it for a reactive one-hero lockdown gives the enemy the fight they want.',
        consequence: 'The enemy engages on their terms; your ult arrives too late to matter.',
        read: 4,
        risk: 5,
        timing: 5,
        teamplay: 6,
      },
      {
        id: 'ward',
        label: 'Leave the fight to place a ward behind the enemy team',
        quality: 'wrong',
        score: 2,
        reasoning:
          'A support leaving a forming fight to ward is a 4v5. Vision should already be placed before the fight; during it, your ult and Living Armor are the contribution.',
        consequence: 'Your team fights without you and the pit is lost.',
        read: 2,
        risk: 3,
        timing: 2,
        teamplay: 2,
      },
    ],
    keyPoints: [
      { label: 'Holds Overgrowth until the enemy commits', patterns: ['hold', 'ждать', 'after', 'после', 'commit'] },
      { label: 'Spreads the team against Echo Slam', patterns: ['spread', 'разойт', 'эхо', 'earthshaker'] },
      { label: 'Uses Living Armor to keep the front line alive', patterns: ['living armor', 'броня', 'armor', 'фронт'] },
      { label: 'Stays alive and positioned behind the wall', patterns: ['behind', 'позади', 'wall', 'стен'] },
    ],
    traps: [
      { label: 'Blinds in and lets Echo Slam hit the team', patterns: ['первым', 'blink first', 'сразу ульт'], penalty: 1.5 },
      { label: 'Leaves the fight to ward', patterns: ['вард во время', 'leave to ward'], penalty: 1.5 },
    ],
    coachNote:
      'Late-game supports win fights by deciding when the fight starts. Your cooldown is the clock.',
  },
  {
    id: 'pro-space-void-23',
    familyId: 'pro-space',
    title: 'Creating space for a greedy carry',
    category: 'map_movement',
    difficulty: 'advanced',
    position: 'offlane',
    minute: 23,
    level: 17,
    heroName: 'Mars',
    heroSlug: 'mars',
    allies: ['Faceless Void', 'Invoker', 'Crystal Maiden', 'Warlock'],
    enemies: ['Terrorblade', 'Storm Spirit', 'Tidehunter', 'Lion', 'Hoodwink'],
    items: ['Blink Dagger', 'Black King Bar', 'Phase Boots', 'Soul Ring', 'Aghanim\u2019s Shard'],
    gold: 1500,
    teamState:
      'Your Void is farming his first big item and is 4k behind the enemy Terrorblade. The enemy is grouping around your T2 mid.',
    mapState:
      'Your team has vision on your side of the map. The enemy has vision on the mid ramp. Both side lanes are even.',
    objective:
      'Buy your carry time without feeding a fight you cannot win.',
    prompt: 'How do you create the space?',
    options: [
      {
        id: 'threaten-side',
        label: 'Show on the far side lane with your support, force a rotation, and back off before they collapse',
        quality: 'best',
        score: 9,
        reasoning:
          'Space is created by credible threats, not by fighting. Mars showing on a side lane forces the enemy to send heroes, which opens the map for Void. The key is to leave before the collapse and not convert the pressure into a bad fight.',
        consequence:
          'The enemy splits their push; Void farms safely for two more minutes and the game stabilises.',
        read: 9,
        risk: 8,
        timing: 8,
        teamplay: 9,
      },
      {
        id: 'defend-mid',
        label: 'Group mid and defend the T2 5v5',
        quality: 'solid',
        score: 5,
        reasoning:
          'Defending together protects the tower but does not create space. A 5v5 with a behind carry is the enemy\u2019s preferred fight, and losing it ends the game faster.',
        consequence: 'A coin-flip fight; even a win costs ultimate cooldowns and map time.',
        read: 5,
        risk: 5,
        timing: 6,
        teamplay: 6,
      },
      {
        id: 'gank-storm',
        label: 'Smoke with Invoker to hunt Storm Spirit',
        quality: 'risky',
        score: 4,
        reasoning:
          'Storm is the hardest hero to catch and the enemy group is nearby. A failed smoke costs your initiation and gives the enemy a free push.',
        consequence: 'You waste the smoke and the T2 falls while you are in their jungle.',
        read: 4,
        risk: 3,
        timing: 5,
        teamplay: 5,
      },
      {
        id: 'farm',
        label: 'Farm your own jungle with the carry',
        quality: 'wrong',
        score: 2,
        reasoning:
          'Sharing farm with the carry while the enemy takes objectives is the opposite of space creation. You are competing with the hero you are supposed to protect.',
        consequence: 'The carry gets less farm and the enemy gets free map control.',
        read: 2,
        risk: 5,
        timing: 2,
        teamplay: 2,
      },
    ],
    keyPoints: [
      { label: 'Creates pressure with a credible side-lane threat', patterns: ['side lane', 'pressure', 'давлен', 'side'] },
      { label: 'Leaves before the enemy collapses', patterns: ['leave before', 'уйти', 'before', 'до коллапса'] },
      { label: 'Opens the map for the carry', patterns: ['void', 'carry', 'space', 'простран', 'фарм'] },
      { label: 'Avoids the 5v5 the enemy wants', patterns: ['5v5', 'avoid', 'избег'] },
    ],
    traps: [
      { label: 'Fights 5v5 to defend instead of creating space', patterns: ['defend 5', 'дефать', 'all mid'], penalty: 1.5 },
      { label: 'Farms the same camps as the carry', patterns: ['with carry farm', 'занимать фарм'], penalty: 1 },
    ],
    coachNote:
      'Space is a threat the enemy believes. Show, make them rotate, and disappear before they can punish it.',
  },
  {
    id: 'pro-advantage-30',
    familyId: 'pro-advantage',
    title: 'Playing with a lead at high ground',
    category: 'decision_making',
    difficulty: 'advanced',
    position: 'soft_support',
    minute: 30,
    level: 18,
    heroName: 'Tusk',
    heroSlug: 'tusk',
    allies: ['Terrorblade', 'Invoker', 'Mars', 'Warlock'],
    enemies: ['Sniper', 'Storm Spirit', 'Bristleback', 'Lion', 'Hoodwink'],
    items: ['Blink Dagger', 'Force Staff', 'Arcane Boots', 'Aghanim\u2019s Shard', 'Black King Bar'],
    gold: 1200,
    teamState:
      'Your team is 10k ahead and has just taken the enemy T2 mid. The enemy is turtling with Sniper and Bristleback. Your Terrorblade has Aegis from the last Rosh.',
    mapState:
      'Enemy high ground is warded by them. Roshan respawns in 2 minutes. All enemy buybacks are up.',
    objective:
      'Convert the lead without giving the enemy a comeback fight on their high ground.',
    prompt: 'What is the correct high-ground plan?',
    options: [
      {
        id: 'starve-shrines',
        label: 'Do not siege yet: choke their jungle, take the shrines, and force them out with the next Rosh',
        quality: 'best',
        score: 9,
        reasoning:
          'With a 10k lead and Aegis, time is on your side. Sniper on high ground is a trap; the way to beat it is to take everything around it and force him to leave. Map control plus the next Rosh converts the lead without a coin-flip.',
        consequence:
          'The enemy loses farm, is forced to contest Rosh, and you fight them in open space.',
        read: 9,
        risk: 9,
        timing: 9,
        teamplay: 8,
      },
      {
        id: 'blink-sniper',
        label: 'Blink and Snowball Sniper on the high ground with Terrorblade following',
        quality: 'solid',
        score: 6,
        reasoning:
          'Killing Sniper would end the defence, but diving high ground with all buybacks up means the enemy gets a second life and your carry is out of position. Tusk is not the hero who survives that dive.',
        consequence: 'Either the game ends or you throw the lead in one bad dive.',
        read: 6,
        risk: 4,
        timing: 6,
        teamplay: 7,
      },
      {
        id: 'force-t3',
        label: 'Stand on the high ground and chip the T3 while Sniper clears waves',
        quality: 'risky',
        score: 4,
        reasoning:
          'Slow siege into Sniper is a losing race. You expose your formation to Lion and Storm while making no progress. The Aegis does not help if nobody dies first.',
        consequence: 'The enemy picks off a hero, the siege breaks, and the lead shrinks.',
        read: 4,
        risk: 4,
        timing: 5,
        teamplay: 5,
      },
      {
        id: 'recall',
        label: 'Recall the whole team to base to shop and regroup',
        quality: 'wrong',
        score: 3,
        reasoning:
          'Giving the enemy free time with a 10k lead is how comebacks start. The map is yours; you should be taking it, not resetting.',
        consequence: 'The enemy farms back into the game and finishes defensive items.',
        read: 3,
        risk: 6,
        timing: 2,
        teamplay: 4,
      },
    ],
    keyPoints: [
      { label: 'Chokes the map instead of diving high ground', patterns: ['choke', 'starve', 'карт', 'душить', 'shrine'] },
      { label: 'Uses the next Rosh to force the enemy out', patterns: ['rosh', 'рош', 'force out', 'выман'] },
      { label: 'Respects Sniper\u2019s high-ground defence', patterns: ['sniper', 'снайпер', 'high ground', 'хай'] },
      { label: 'Keeps the Aegis for the fight that matters', patterns: ['aegis', 'эгид', 'fight', 'файт'] },
    ],
    traps: [
      { label: 'Dives high ground with all buybacks up', patterns: ['dive', 'залет', 'высоко'], penalty: 1.5 },
      { label: 'Resets with the lead instead of pressing it', patterns: ['recall', 'в базу', 'regroup'], penalty: 1 },
    ],
    coachNote:
      'A lead is not a permission slip to dive. It is time you can spend on the map instead of on the tower.',
  },
];
