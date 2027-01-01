// Teams: code, city, kit colour, trim colour, text on kit, home ground, scoring factor, spin help, pace help
const TEAMS = [
  ['CSK', 'Chennai', '#f2bd1d', '#17396b', '#1a1a1a', 'Chepauk', 0.93, 1.14, 0.98],
  ['MI', 'Mumbai', '#0b59b5', '#d9b25f', '#ffffff', 'Wankhede', 1.05, 0.95, 1.05],
  ['RCB', 'Bengaluru', '#b5122b', '#161616', '#ffffff', 'Chinnaswamy', 1.1, 0.94, 0.99],
  ['KKR', 'Kolkata', '#4a2a88', '#e8b83a', '#ffffff', 'Eden Gardens', 1.06, 1.03, 1.0],
  ['SRH', 'Hyderabad', '#ee6a1c', '#1b1b1b', '#1a1a1a', 'Uppal', 1.07, 0.97, 1.0],
  ['RR', 'Jaipur', '#e2387f', '#20307a', '#ffffff', 'Sawai Mansingh', 1.0, 1.03, 1.0],
  ['DC', 'Delhi', '#2b74dd', '#d8232f', '#ffffff', 'Kotla', 1.05, 1.06, 0.96],
  ['PBKS', 'Punjab', '#e5463f', '#d7d9de', '#ffffff', 'Mullanpur', 1.0, 0.97, 1.06],
  ['GT', 'Ahmedabad', '#20385f', '#c9a45c', '#ffffff', 'Motera', 1.02, 1.0, 1.03],
  ['LSG', 'Lucknow', '#0f97a8', '#f07f2e', '#ffffff', 'Ekana', 0.93, 1.08, 1.02],
].map((t, i) => ({
  i,
  code: t[0],
  city: t[1],
  kit: t[2],
  trim: t[3],
  ink: t[4],
  ground: t[5],
  bat: t[6],
  spin: t[7],
  pace: t[8],
}));

// name | role (B batter, K keeper, A all-rounder, P bowler) | country | batting | power | bowling | f pace / s spin | natural position
// A star after the name means uncapped. Ratings are this game's own estimates, not official numbers.
const RAW = {
  CSK: `MS Dhoni*|K||58|74|0||7
Ruturaj Gaikwad|B||84|70|0||1
Sanju Samson|K||84|85|0||1
Ayush Mhatre*|B||75|83|20|s|1
Dewald Brevis|B|SA|77|88|25|s|4
Shivam Dube|A||76|86|46|f|5
Urvil Patel*|K||67|84|0||3
Noor Ahmad|P|AFG|20|34|87|s|10
Nathan Ellis|P|AUS|22|30|83|f|10
Shreyas Gopal*|P||34|34|62|s|8
Khaleel Ahmed|P||8|10|77|f|11
Ramakrishna Ghosh*|A||48|58|60|f|7
Mukesh Choudhary*|P||8|10|64|f|11
Jamie Overton|A|ENG|52|68|75|f|7
Gurjapneet Singh*|P||12|18|64|f|11
Anshul Kamboj|P||28|36|80|f|9
Prashant Veer*|A||62|74|67|s|6
Kartik Sharma*|K||67|84|0||5
Rahul Chahar|P||20|26|71|s|10
Akeal Hosein|P|WI|38|46|79|s|9
Matt Henry|P|NZ|24|38|80|f|10
Matthew Short|A|AUS|75|77|62|s|1
Sarfaraz Khan|B||71|72|0||4
Zak Foulkes|A|NZ|44|52|70|f|8
Aman Khan*|A||48|64|50|f|7`,
  DC: `Nitish Rana|B||74|74|40|s|3
Abishek Porel*|K||71|72|0||2
Ajay Mandal*|A||44|46|58|s|8
Ashutosh Sharma*|B||66|85|0||6
Axar Patel|A||74|77|82|s|5
Dushmantha Chameera|P|SL|18|26|75|f|10
Karun Nair|B||73|70|0||3
KL Rahul|K||88|82|0||1
Kuldeep Yadav|P||22|18|88|s|10
Madhav Tiwari*|A||44|52|56|f|8
Mitchell Starc|P|AUS|28|38|86|f|9
Sameer Rizvi*|B||69|78|0||5
T Natarajan|P||6|8|77|f|11
Tripurana Vijay*|P||32|34|58|s|9
Tristan Stubbs|B|SA|81|83|30|s|5
Vipraj Nigam*|A||50|68|72|s|7
Mukesh Kumar|P||8|10|73|f|11
Auqib Nabi*|P||30|34|72|f|9
Pathum Nissanka|B|SL|81|76|0||1
David Miller|B|SA|76|82|0||5
Ben Duckett|B|ENG|78|82|0||1
Lungi Ngidi|P|SA|8|12|80|f|11
Kyle Jamieson|P|NZ|34|48|76|f|8
Prithvi Shaw|B||66|80|0||1
Sahil Parakh*|B||56|70|0||1`,
  GT: `Anuj Rawat*|K||62|67|0||6
Glenn Phillips|B|NZ|76|82|58|s|5
Gurnoor Brar*|P||18|24|65|f|10
Ishant Sharma|P||6|8|66|f|11
Jayant Yadav|A||36|34|60|s|8
Jos Buttler|K|ENG|86|84|0||3
Kagiso Rabada|P|SA|24|34|89|f|9
Kumar Kushagra*|K||60|66|0||6
Manav Suthar*|P||28|28|67|s|9
Mohammed Siraj|P||8|12|84|f|11
Arshad Khan*|A||40|56|65|f|8
Nishant Sindhu*|A||54|58|58|s|6
Prasidh Krishna|P||6|8|83|f|11
R Sai Kishore|P||24|28|79|s|10
Rahul Tewatia|A||64|80|40|s|6
Rashid Khan|P|AFG|42|68|89|s|8
Sai Sudharsan|B||91|77|0||1
Shahrukh Khan*|B||64|82|20|s|6
Shubman Gill|B||91|80|0||1
Washington Sundar|A||70|68|74|s|5
Jason Holder|A|WI|56|74|83|f|7
Tom Banton|K|ENG|72|82|0||3
Ashok Sharma*|P||8|10|69|f|11
Luke Wood|P|ENG|20|28|73|f|10
Prithvi Raj*|P||6|8|60|f|11`,
  KKR: `Ajinkya Rahane|B||74|72|0||2
Angkrish Raghuvanshi*|K||76|75|0||3
Anukul Roy*|A||46|56|67|s|7
Harshit Rana|P||30|42|80|f|9
Manish Pandey|B||66|64|0||4
Ramandeep Singh*|A||60|80|46|f|6
Rinku Singh|B||78|84|10|s|5
Rovman Powell|B|WI|69|84|30|f|5
Sunil Narine|A|WI|60|80|88|s|1
Umran Malik|P||6|8|68|f|11
Vaibhav Arora*|P||14|18|78|f|10
Varun Chakravarthy|P||10|10|89|s|11
Cameron Green|A|AUS|81|83|70|f|3
Mustafizur Rahman|P|BAN|6|8|81|f|11
Matheesha Pathirana|P|SL|6|8|82|f|11
Tejasvi Dahiya*|K||56|74|0||6
Finn Allen|K|NZ|74|94|0||1
Rachin Ravindra|A|NZ|76|74|58|s|2
Tim Seifert|K|NZ|72|80|0||1
Akash Deep|P||14|24|73|f|10
Rahul Tripathi|B||68|70|0||3
Prashant Solanki*|P||14|14|61|s|10
Kartik Tyagi*|P||10|14|77|f|11
Sarthak Ranjan*|B||55|64|0||2
Daksh Kamra*|A||40|48|55|s|8`,
  LSG: `Abdul Samad*|B||64|83|20|s|6
Aiden Markram|B|SA|81|76|48|s|2
Akash Singh*|P||6|8|65|f|11
Arjun Tendulkar*|A||30|38|58|f|9
Arshin Kulkarni*|A||56|64|46|f|2
Avesh Khan|P||10|16|77|f|11
Ayush Badoni*|B||74|74|30|s|5
Digvesh Rathi*|P||6|6|78|s|11
Himmat Singh*|B||60|64|0||5
Manimaran Siddharth*|P||8|10|67|s|11
Matthew Breetzke|B|SA|73|71|0||3
Mayank Yadav|P||6|6|77|f|11
Mohammed Shami|P||14|28|81|f|10
Mitchell Marsh|A|AUS|86|87|40|f|1
Mohsin Khan*|P||10|16|75|f|10
Nicholas Pooran|K|WI|83|93|0||3
Prince Yadav*|P||8|12|75|f|11
Rishabh Pant|K||79|81|0||4
Shahbaz Ahmed|A||56|62|63|s|7
Josh Inglis|K|AUS|81|83|0||3
Mukul Choudhary*|K||60|80|0||6
Akshat Raghuwanshi*|B||58|70|0||4
Wanindu Hasaranga|A|SL|46|60|82|s|7
Anrich Nortje|P|SA|10|16|79|f|11
Naman Tiwari*|P||6|8|62|f|11`,
  MI: `Shardul Thakur|A||46|62|71|f|8
Sherfane Rutherford|B|WI|75|83|30|f|5
Mayank Markande|P||12|14|68|s|11
AM Ghazanfar|P|AFG|12|20|79|s|10
Ashwani Kumar*|P||6|8|70|f|11
Corbin Bosch|A|SA|48|62|80|f|7
Deepak Chahar|P||28|44|75|f|9
Hardik Pandya|A||77|86|78|f|5
Jasprit Bumrah|P||8|14|95|f|11
Mitchell Santner|A|NZ|50|60|82|s|7
Naman Dhir*|A||71|82|36|s|5
Raghu Sharma*|P||8|10|64|s|11
Raj Bawa*|A||48|60|52|f|7
Robin Minz*|K||56|76|0||6
Rohit Sharma|B||80|82|0||1
Ryan Rickelton|K|SA|81|85|0||1
Suryakumar Yadav|B||86|89|0||3
Tilak Varma|B||84|81|30|s|4
Trent Boult|P|NZ|12|20|85|f|10
Will Jacks|A|ENG|76|82|66|s|3
Quinton de Kock|K|SA|79|81|0||1
Atharva Ankolekar*|A||36|42|58|s|8
Mohammad Izhar*|P||6|8|61|f|11
Danish Malewar*|B||58|62|0||3
Mayank Rawat*|A||44|58|50|s|7`,
  PBKS: `Arshdeep Singh|P||10|18|87|f|11
Azmatullah Omarzai|A|AFG|66|76|76|f|6
Harnoor Singh*|B||58|60|0||1
Harpreet Brar*|P||38|50|74|s|8
Lockie Ferguson|P|NZ|10|14|81|f|11
Marco Jansen|A|SA|60|75|83|f|7
Marcus Stoinis|A|AUS|75|84|56|f|5
Mitch Owen|A|AUS|66|86|48|f|1
Musheer Khan*|A||58|60|54|s|4
Nehal Wadhera*|B||74|77|0||4
Prabhsimran Singh*|K||80|84|0||1
Priyansh Arya*|B||74|91|0||1
Pyla Avinash*|B||52|72|0||4
Shashank Singh*|B||74|84|15|f|5
Shreyas Iyer|B||88|85|0||3
Suryansh Shedge*|A||50|74|44|f|7
Vishnu Vinod*|K||56|74|0||5
Vyshak Vijaykumar*|P||18|28|74|f|10
Xavier Bartlett|P|AUS|22|36|77|f|10
Yash Thakur*|P||6|8|69|f|11
Yuzvendra Chahal|P||8|8|83|s|11
Ben Dwarshuis|P|AUS|34|52|77|f|8
Cooper Connolly|A|AUS|77|82|58|s|3
Vishal Nishad*|P||6|8|59|s|11
Pravin Dubey*|P||26|32|60|s|9`,
  RR: `Donovan Ferreira|K|SA|70|88|38|s|6
Ravindra Jadeja|A||74|70|80|s|5
Sam Curran|A|ENG|70|74|74|f|5
Dhruv Jurel|K||77|76|0||5
Jofra Archer|P|ENG|24|46|88|f|9
Kwena Maphaka|P|SA|8|12|74|f|11
Lhuan-dre Pretorius|K|SA|70|83|0||1
Nandre Burger|P|SA|8|10|77|f|11
Riyan Parag|A||79|82|52|s|4
Sandeep Sharma|P||8|10|78|f|11
Shimron Hetmyer|B|WI|72|86|0||5
Shubham Dubey*|B||58|76|0||6
Tushar Deshpande|P||14|20|72|f|10
Vaibhav Sooryavanshi*|B||85|98|10|s|1
Yashasvi Jaiswal|B||87|87|10|s|1
Yudhvir Singh*|P||20|36|64|f|9
Ravi Bishnoi|P||10|12|82|s|11
Adam Milne|P|NZ|10|18|77|f|11
Ravi Singh*|K||52|70|0||5
Sushant Mishra*|P||6|8|62|f|11
Kuldeep Sen*|P||8|10|66|f|11
Vignesh Puthur*|P||6|6|69|s|11
Yash Punja*|P||6|8|62|s|11
Aman Rao*|B||56|68|0||1
Brijesh Sharma*|P||8|10|63|f|11`,
  RCB: `Virat Kohli|B||92|82|0||1
Phil Salt|K|ENG|80|90|0||1
Devdutt Padikkal|B||80|79|0||3
Rajat Patidar|B||82|91|0||4
Tim David|B|AUS|75|92|25|s|6
Krunal Pandya|A||66|68|79|s|6
Romario Shepherd|A|WI|56|88|70|f|7
Jitesh Sharma|K||71|86|0||5
Bhuvneshwar Kumar|P||14|16|89|f|10
Yash Dayal*|P||6|8|74|f|11
Josh Hazlewood|P|AUS|8|10|90|f|11
Suyash Sharma*|P||6|6|77|s|11
Abhinandan Singh*|P||6|8|61|f|11
Jacob Bethell|A|ENG|76|80|55|s|3
Nuwan Thushara|P|SL|6|8|78|f|11
Rasikh Dar*|P||16|26|80|f|10
Swapnil Singh*|A||36|46|62|s|8
Venkatesh Iyer|A||77|80|35|f|3
Mangesh Yadav*|A||32|46|65|f|9
Jacob Duffy|P|NZ|10|14|82|f|11
Jordan Cox|K|ENG|71|77|0||4
Satvik Deswal*|A||40|46|56|s|8
Vicky Ostwal*|P||20|20|64|s|10
Vihaan Malhotra*|B||60|64|34|s|3
Kanishk Chouhan*|A||44|54|56|s|8`,
  SRH: `Abhishek Sharma|A||82|95|54|s|1
Aniket Verma*|B||66|87|0||6
Brydon Carse|A|ENG|42|56|77|f|8
Eshan Malinga|P|SL|8|10|82|f|11
Harsh Dubey*|A||42|52|71|s|8
Harshal Patel|P||24|34|80|f|9
Heinrich Klaasen|K|SA|89|86|0||4
Ishan Kishan|K||84|88|0||3
Jaydev Unadkat|P||12|18|75|f|10
Kamindu Mendis|A|SL|72|73|60|s|4
Nitish Kumar Reddy|A||74|80|64|f|5
Pat Cummins|P|AUS|40|60|83|f|8
R Smaran*|B||66|68|0||4
Travis Head|B|AUS|82|90|40|s|1
Zeeshan Ansari*|P||10|12|72|s|11
Liam Livingstone|A|ENG|70|87|64|s|5
Jack Edwards|A|AUS|54|66|67|f|7
Salil Arora*|K||62|78|0||5
Shivam Mavi|P||20|30|69|f|10
Shivang Kumar*|A||44|54|66|s|8
Krains Fuletra*|P||6|8|60|s|11
Praful Hinge*|P||8|10|68|f|11
Amit Kumar*|P||6|8|60|s|11
Onkar Tarmale*|P||6|8|61|f|11
Sakib Hussain*|P||6|8|71|f|11`,
};
const P = [];
const RTYPE = { f: 'Fast bowler', s: 'Spinner' };
function rerate(p) {
  // everything that follows from batting, power and bowling
  p.bv = Math.round(p.bat * 0.55 + p.hit * 0.45);
  const hi = Math.max(p.bv, p.bowl),
    lo = Math.min(p.bv, p.bowl);
  p.ovr = Math.min(98, Math.round(hi + Math.max(0, lo - 45) * 0.17 + (p.role === 'K' ? 1.5 : 0)));
  p.val = Math.max(p.base || 30, Math.round(150 * Math.exp(0.112 * (p.ovr - 72)) * (p.os ? 0.95 : 1.1)));
  return p;
}
function addPlayer(l, prev) {
  const [n, role, c, b, h, w, k, pos] = l.split('|'),
    un = n.endsWith('*');
  const p = {
    i: P.length,
    n: n.replace('*', ''),
    role,
    c: c || 'IND',
    os: !!c,
    un,
    bat: +b,
    hit: +h,
    bowl: +w,
    k: k || '',
    pos: +pos,
    prev,
  };
  rerate(p);
  p.base = un ? 30 : p.ovr >= 84 ? 200 : p.ovr >= 80 ? 150 : p.ovr >= 76 ? 100 : p.ovr >= 71 ? 75 : 50;
  rerate(p);
  P.push(p);
  return p;
}
// order matters: saved games refer to players by position, so never add, remove or reorder names here. See README
TEAMS.forEach((t) => RAW[t.code].split('\n').forEach((l) => addPlayer(l, t.i)));
const ROLE = { B: 'Batter', K: 'Keeper', A: 'All-rounder', P: 'Bowler' };
const roleOf = (p) => (p.role === 'P' ? (p.k === 's' ? 'Spinner' : 'Fast bowler') : ROLE[p.role]);
if (typeof module !== 'undefined') module.exports = { TEAMS, P, ROLE, roleOf };
