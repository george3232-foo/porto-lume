import { countryStops } from './country';
import { desk, garage, wharf } from './incidents';
import { PLACES, type Spot } from './layout';
import { counter } from './venues';

export const chapters = [
  'A New Arrival',
  'Making a Living',
  'The Night Circuit',
  'Trouble at the Docks',
  'Friends in High Places',
  'The City Divided',
  'The Big Score',
  'Under the Sun',
];
export const lastSteps = [1, 4, 10, 13, 15, 17, 21, 23];
export const fees = [80, 160, 240, 320, 400, 480, 750, 1000];
export const finish = 24;
export const chapterOf = (step: number) => lastSteps.findIndex((end) => step <= end);
export const factions = [
  'Molo Tre Union',
  'Bellini Group',
  'Vesper Crew',
  'Porto Lume Police',
  'Costa Racing Club',
  'Aurora Hospitality',
  'Valle Cooperative',
];
export const resolutions = [
  {
    title: 'A working waterfront',
    site: countryStops[2].p,
    place: 'Valle Cooperative',
    line: 'Alba • The first truck through the new gate carried peaches. We kept the berth. The growers kept their road. Your name is on the first shift.',
    benefit: 'Freight · The packing round',
    job: 2,
  },
  {
    title: 'Keys to the marina',
    site: counter('bank'),
    place: 'Banca Aurora',
    line: 'Leone • There’s a new brass plaque on Pier Three. The hotel owns the waterfront now. The queue for the public ferry starts two streets inland.',
    benefit: 'Hotel uniforms · The fitting',
    job: 3,
  },
  {
    title: 'The night harbour',
    site: counter('tailor'),
    place: 'Sartoria',
    line: 'Ivo • Every gate opens for us after sunset. The union gets its night shift back, but even Alba pays a toll. Yours is the only scooter they wave through.',
    benefit: 'Night courier · Lunch express',
    job: 1,
  },
  {
    title: 'The public record',
    site: desk,
    place: 'Commissariato',
    line: 'Serra • The judge froze the sale. We printed every name in the morning edition, including mine. For the first time in years, the pier has no gate.',
    benefit: 'Public notices · First edition',
    job: 4,
  },
];
export type CampaignRecord = {
  active: boolean;
  step: number;
  remaining: number;
  dock: number;
  witness: number;
  crew: number;
  verdict: number;
  endings: number;
  mandate: number;
};
export const blankCampaign = (): CampaignRecord => ({
  active: false,
  step: 0,
  remaining: 0,
  dock: -1,
  witness: -1,
  crew: -1,
  verdict: -1,
  endings: 0,
  mandate: -1,
});
// Recompute influence from the signed decisions, never from client-supplied scores.
export function trust(r: CampaignRecord) {
  const a = [Number(r.step > 1), 0, 0, 0, Number(r.step > 4) + Number(r.step > 10), 0, Number(r.step > 3)];
  if (r.dock === 0) {
    a[0] += 2;
    a[2]--;
    a[6]++;
  }
  if (r.dock === 2) {
    a[2] += 3;
    a[0]--;
    a[4]++;
  }
  if (r.witness === 1) {
    a[1] += 3;
    a[5] += 2;
    a[3]--;
    a[6]--;
  }
  if (r.witness === 3) {
    a[3] += 3;
    a[1]--;
    a[5]++;
  }
  if (r.crew >= 0) a[r.crew]++;
  if (r.verdict >= 0) a[r.verdict]++;
  return a;
}
export const crewPlan = [
  {
    site: countryStops[2].p,
    place: 'Valle Cooperative',
    item: 'Borrow a produce seal',
    line: 'Nina • Here’s a crate with a false bottom. Put the deed under the lemons and take the east road. My father packed the fruit himself.',
    heat: 1,
    gates: [
      [82, -370],
      [134, -196],
    ],
    exit: wharf,
    meet: 'Molo Tre',
  },
  {
    site: counter('tailor'),
    place: 'Sartoria',
    item: 'Collect the hotel livery',
    line: 'Leone • A blue jacket gets you as far as the lobby. After that you’re on your own. Take the deed to my driver on the west side.',
    heat: 2,
    gates: [
      [-32, -370],
      [-80, -196],
    ],
    exit: garage,
    meet: 'Garage Vela',
  },
  {
    site: garage,
    place: 'Garage Vela',
    item: 'Take the duplicate case',
    line: 'Ivo • The empty case will buy us a minute. Take the centre road to the west pier. I’m sending three cars. None of them are ours.',
    heat: 3,
    gates: [
      [32, -370],
      [-32, -146],
    ],
    exit: { x: -96, z: 10 },
    meet: 'Ponente pier',
  },
  {
    site: desk,
    place: 'Commissariato',
    item: 'Sign out the evidence bag',
    line: 'Serra • I signed the warrant. Someone changed the dispatch order. Follow the east route and bring the sealed original to the desk.',
    heat: 1,
    gates: [
      [82, -370],
      [82, -96],
    ],
    exit: desk,
    meet: 'Commissariato',
  },
];
export type Choice = { id: number; label: string; detail: string; enabled: boolean };
export function choices(r: CampaignRecord): Choice[] {
  const offer = (id: number, label: string, detail: string, enabled = true) => ({ id, label, detail, enabled });
  switch (r.step) {
    case 12:
      return [
        offer(0, 'Give Alba the original', 'Union +2 · Valle +1 · Vesper −1'),
        offer(2, 'Give Ivo the original', 'Vesper +3 · Costa +1 · Union −1'),
      ];
    case 14:
      return [
        offer(3, 'Protect the witness', 'Police +3 · Aurora +1 · Bellini −1'),
        offer(1, 'Accept the hotel deal', 'Bellini +3 · Aurora +2 · Police −1 · Valle −1'),
      ];
    case 16:
      return crewPlan.map((plan, i) =>
        offer(i, factions[i], `${plan.place} · ${plan.heat}★ · Trust 3 required`, trust(r)[i] >= 3),
      );
    case 22:
      return resolutions.map((out, i) =>
        offer(
          i,
          i === 3 ? 'Publish every name' : `Back ${factions[i]}`,
          i === 3 ? 'Independent · Take the file to Serra' : `Requires their crew · ${out.place}`,
          i === 3 || r.crew === i,
        ),
      );
    default:
      return [];
  }
}
export type Beat = {
  point: Spot;
  task: string;
  speaker: string;
  line: string;
  mode: 'foot' | 'park' | 'gate';
  puzzle?: number[];
};
const foot = (point: Spot, task: string, speaker: string, line: string): Beat => ({
  point,
  task,
  speaker,
  line,
  mode: 'foot',
});
const park = (point: Spot, task: string, speaker: string, line: string): Beat => ({
  point,
  task,
  speaker,
  line,
  mode: 'park',
});
const gate = (x: number, z: number, task: string): Beat => ({
  point: { x, z },
  task,
  speaker: 'Costa radio',
  line: 'Pass between the gold markers in any road vehicle. Watch the cross traffic.',
  mode: 'gate',
});
const course = [
  [-32, -196],
  [-32, -96],
  [32, -96],
  [82, -96],
  [82, 1.7],
];
export const racing = (step: number) => step >= 6 && step <= 10;
export const carrying = (step: number) => [1, 4, 12, 13, 15, 18, 19, 20, 21, 22, 23].includes(step);
export function beat(r: CampaignRecord): Beat {
  const i = r.step,
    crew = crewPlan[r.crew];
  if (racing(i)) {
    const [x, z] = course[i - 6];
    return gate(x, z, `Costa · Gate ${i - 5} of 5`);
  }
  switch (i) {
    case 0:
      return foot(
        counter('bakery'),
        'Read the note at Panificio Luna',
        'Sofia · Panificio Luna',
        'A passenger left this in the bread basket. It says Pier Three was sold yesterday. Funny. My brother unloads flour there, and he’s never heard of the buyer.',
      );
    case 1:
      return foot(
        PLACES.pier,
        'Take the note to Alba on the east pier',
        'Alba · Molo Tre',
        'That’s my signature, right down to the ink blot. I was in Valle yesterday. Help me prove it before the council meets.',
      );
    case 2:
      return park(
        garage,
        'Collect the crates at Garage Vela',
        'Teo · Costa Racing',
        'I saved the delivery crates. The carbon copies are still under the lids. Take them to the pumps at Levante.',
      );
    case 3:
      return park(
        PLACES.fuel,
        'Unload at Levante pumps',
        'Nina · Valle Cooperative',
        'See the date? Alba signed here, eighty crates of lemons. Now look at the stub. Somebody has torn off the berth number.',
      );
    case 4:
      return foot(
        counter('tailor'),
        'Show Elena the torn stub at Sartoria',
        'Elena · Sartoria',
        'My nephew races for Costa. He followed the courier. Keep up with his route and he’ll tell you where the stub went.',
      );
    case 5:
      return park(
        { x: -80, z: -196 },
        'Start the night run in a vehicle',
        'Teo · Costa Racing',
        'The streetlights are on. Five gates, ninety seconds. Head east, turn south, then follow my markers to the water.',
      );
    case 11:
      return {
        ...foot(
          wharf,
          'Lift the freight slip at Molo Tre',
          'Alba · The carbon job',
          'The auctioneer’s case is on the wharf. Match the three torn stubs in sailing order. Take the slip and shake the patrol before you come to me.',
        ),
        puzzle: [3, 1, 2],
      };
    case 12:
      return foot(
        PLACES.pier,
        'Decide who keeps the slip at the pier',
        'Alba · Molo Tre',
        'We can get the growers to swear to this. Ivo says he can make the sale disappear tonight. He never said what he’d want in return.',
      );
    case 13:
      return r.dock === 0
        ? foot(
            counter('bakery'),
            'Leave Alba’s copy with Sofia',
            'Sofia · Molo Tre',
            'I’ll keep it with the flour receipts. Chiara has the other half at Banca Aurora. Ask her about the man in the white suit.',
          )
        : foot(
            garage,
            'Deliver the slip to Ivo at Vela',
            'Ivo · Vesper Crew',
            'That white suit at the bank? Leone Bellini. His hotel buys a pier for the price of a suitcase. Ask Chiara what’s in it.',
          );
    case 14:
      return foot(
        counter('bank'),
        'Meet the hotel witness at Banca Aurora',
        'Chiara · Aurora Hospitality',
        'Leone offered me the front desk if I keep quiet. Detective Serra offered protection. Who gets my copy of the contract?',
      );
    case 15:
      return r.witness === 3
        ? foot(
            desk,
            'File the statement with Serra',
            'Serra · Porto Lume Police',
            'The bank has a substitute deed on file. I can get a warrant, but the night watch answers to Bellini. Meet me at Rico’s.',
          )
        : foot(
            counter('books'),
            'Deliver the offer at Libreria',
            'Leone · Bellini Group',
            'I’ll give the growers a loading slot if you find the original. My daughter drew up the new marina. See it before you judge.',
          );
    case 16:
      return foot(
        counter('pizza'),
        'Pick your crew at Rico’s pizzeria',
        'Rico · The back table',
        'Two crews turned up for dinner. One gets to ride with you. Read the route and the heat before you pick.',
      );
    case 17:
      return foot(crew.site, `${crew.item} · ${crew.place}`, factions[r.crew], crew.line);
    case 18:
      return {
        ...foot(
          counter('bank'),
          'Recover the deed at Banca Aurora',
          'Chiara · The Big Score',
          `Put the four deed stamps back in issue order. Once you leave, expect a ${crew.heat}-star search. Get clear, drive both escape gates and meet at ${crew.meet}.`,
        ),
        puzzle: [
          [2, 4, 1, 3],
          [4, 2, 3, 1],
          [3, 1, 4, 2],
          [1, 3, 2, 4],
        ][r.crew],
      };
    case 19:
    case 20: {
      const [x, z] = crew.gates[i - 19];
      return gate(x, z, `Escape · Gate ${i - 18} of 2`);
    }
    case 21:
      return foot(
        crew.exit,
        `Deliver the case · ${crew.meet}`,
        factions[r.crew],
        'The signature underneath the forgery belongs to the people of Porto Lume. The deed is in your hands. Alba’s waiting on the east pier.',
      );
    case 22:
      return foot(
        PLACES.pier,
        'Choose the harbour’s future on the pier',
        'Alba · Before the vote',
        'If you keep the deal, your crew writes the new lease. Or we give Serra the whole file. There are names in there neither of us wants to read.',
      );
    case 23: {
      const out = resolutions[r.verdict];
      return foot(
        out.site,
        `Sign the deed · ${out.place}`,
        factions[r.verdict],
        `The vote is called. This signature puts the waterfront in the hands of ${factions[r.verdict]}. Your work here will change the pay on ${out.benefit}.`,
      );
    }
    default:
      throw Error('No further chapter');
  }
}
