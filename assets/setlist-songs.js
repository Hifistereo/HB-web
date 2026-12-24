/* Song pool for /setlists/ (test phase).
   Row: id | title | artist | language | programme | style | BPM | energy 1-5 | danceability 1-5 | hit | minutes | tier
   - id: used in shared links. Never renumber or reuse; add new songs with the next free number.
   - programme: B = Henrix Band, A = Henrix Alternative, AB = both, BV / AV = "maybe" for Alternative (picked automatically last).
   - BPM: "~" = estimate, empty = unknown. Energy and danceability are starting estimates.
   - hit: 1 = may open or close a set. x = never added automatically (seasonal, ceremonial).
   - tier: 1 = current repertoire (used for automatic filling), 2 = played earlier or not ready yet, shown as "Pēc vienošanās". */
window.HENRIX_SONGS = `
1|Ai dundur|Jūras balss|LV|BV|Rokenrols|186|4|5|1|3|1
2|Balta saule||LV|B|Pop||2|3||3.5|1
3|Čaļi|Musiqq|LV|B|Pop|118|4|4||3.5|1
4|Četri krasti|Prāta Vētra|LV|AB|Poproks|108|3|3|1|4|1
5|Dārznieks|Viktors Buntovskis|LV|B|Pop||3|3||3.5|1
6|Dieviņš|Dons|LV|B|Pop|108|4|4||3.5|1
7|Dzeltenie aizkari|Dālderi|LV|B|Kantri|94|4|4|1|3.5|1
8|Dzelzsgriezējs|Līvi|LV|B|Roks||3|3||4|1
9|Dzintars tavos matos|Raimonds Pauls|LV|B|Bosanova|136|2|3||3.5|1
10|Dzīve bez apstājas||LV|B|Pop||4|4||3.5|1
11|Ja tu mīli|Vigra|LV|B|Pop||3|3||3.5|1
12|Kad Ēģiptē sniegs|Tumsa|LV|B|Poproks|102|3|3||4|1
13|Kaija|Bruģis|LV|B|Šlāgeris|126|2|3||3.5|1
14|Kam nav draudziņa (Tā es tevi mīlēšu)|Raimonds Pauls|LV|B|Šlāgeris|134|3|4||3|1
15|Kurtizāņu ugunskurs|Dakota|LV|B|Pop|114|4|4|1|4|1
16|Laternas|Sudden Lights|LV|B|Poproks||3|3||3.5|1
17|Laternu stundā|Raimonds Pauls|LV|B|Šlāgeris|114|2|3||3.5|1
18|Lidmašīnas|Prāta Vētra|LV|BV|Poproks|140|4|4|1|4|1
19|Nepareizā dziesma|Raimonds Pauls|LV|B|Pop|120|3|4||3|1
20|Ogles|Prāta Vētra|LV|B|Poproks||3|3||4|1
21|Pa ceļam|Dons|LV|B|Pop|130|3|4|1|3.5|1
22|Paralēles|Prāta Vētra|LV|B|Poproks|120|3|4||4|1
23|Pilnmēness naktī|Igo|LV|B|Poproks||3|3||4|1
24|Rudens|Prāta Vētra|LV|B|Poproks|106|2|2||4|1
25|Signāls|Dons|LV|B|Pop|104|3|3||3.5|1
26|Spogulīt, spogulīt|Prāta Vētra|LV|B|Pop||3|4||3.5|1
27|Tu tuvojies sev|Z-Scars|LV|B|Poproks||3|3||3.5|1
28|Tu un es|Pienvedēja Piedzīvojumi|LV|B|Pop||4|4||3.5|1
29|Tuvu, tuvu|Lādezers|LV|B|Pop|120|3|4||3.5|1
30|Tuvums|Dons|LV|B|Lēna||2|2||4|1
31|Uzmini nu|H2O|LV|B|Lēna|150|2|2||4|1
32|Vējā|Fēlikss Ķiģelis|LV|AB|Roks|130|4|4|1|3.5|1
33|Vējiem līdzi|Gacho|LV|B|Pop||3|3||3.5|1
34|Zīlīte|Remix|LV|B|Pop|140|4|4|1|3.5|1
35|24K Magic|Bruno Mars|EN|B|Fanks|108|4|5||3.5|1
36|A Little Less Conversation|Elvis Presley|EN|AB|Rokenrols|114|4|5|1|3.5|1
37|A Sky Full of Stars|Coldplay|EN|B|Pop|~125|4|4||4.5|1
38|Ai Se Eu Te Pego|Michel Teló|PT|B|Latino|96|4|5|1|3|1
39|Beautiful Things|Benson Boone|EN|AB|Poproks|~105|3|2||3|1
40|Can’t Stop the Feeling!|Justin Timberlake|EN|BV|Pop|118|4|5|1|4|1
41|Celebration|Kool & The Gang|EN|B|Disko|122|5|5|1|4|1
42|Driving Home for Christmas|Chris Rea|EN|B|Ziemassvētki|~105|2|2|x|4|1
43|Feel|Robbie Williams|EN|B|Pop|~98|3|2||4.5|1
44|Have You Ever Seen the Rain|Creedance Clearwater Revival|EN|B|Klasiskais roks|122|3|3|1|3|1
45|I Feel Good|James Brown|EN|BV|Souls|144|5|5|1|3|1
46|Kiss|Prince|EN|BV|Fanks|116|3|4||4|1
47|La Bamba|Los Lobos|ES|B|Latino|150|5|5|1|3|1
48|Living Next Door to Alice|Smokie|EN|B|Klasiskais roks|126|3|3|1|3.5|1
49|Losing My Religion|R.E.M.|EN|BV|Alternatīvais roks|~125|3|3||4.5|1
50|Love Me Again|John Newman|EN|B|Pop|~126|4|4||4|1
51|Magic|Coldplay|EN|B|Lēna|93|2|2||4.5|1
52|Radio Ga Ga|Queen|EN|B|Klasiskais roks|~112|3|3||4.5|1
53|Save Tonight|Eagle-Eye Cherry|EN|B|Poproks|~120|3|3||4|1
54|September|Earth, Wind & Fire|EN|B|Disko|128|5|5|1|3.5|1
55|Sex Bomb|Tom Jones|EN|B|Disko|~123|4|5||3.5|1
56|Simply The Best|Tina Turner|EN|BV|Poproks|108|4|3|1|4|1
57|Sweet Home Alabama|Lynyrd Skynyrd|EN|BV|Klasiskais roks|98|4|4|1|4.5|1
58|Thinking Out Loud|Ed Sheeran|EN|B|Lēna|79|1|2||4.5|1
59|Watermelon Sugar|Harry Styles|EN|B|Pop|~95|3|4||3|1
60|What’s Up|4 Non Blondes|EN|B|Poproks|136|3|2|1|4.5|1
61|Yellow|Coldplay|EN|BV|Poproks|86|2|2||4.5|1
62|Are You Gonna Be My Girl|Jet|EN|AB|Roks|212|5|5|1|3.5|1
63|It’s My Life|Bon Jovi|EN|AB|Roks|120|5|4|1|4|1
64|Let Me Entertain You|Robbie Williams|EN|AB|Roks|126|5|4|1|4.5|1
65|Lonely Boy|The Black Keys|EN|AB|Roks|174|5|5|1|3.5|1
66|Sex On Fire|Kings of Leon|EN|AB|Roks|150|5|4|1|3.5|1
67|Sleeping in My Car|Roxette|EN|BV|Roks|136|4|4||3.5|1
68|Use Somebody|Kings of Leon|EN|BV|Roks|136|3|2||4|1
69|Wicked Game|HIM / Chris Isaak|EN|AB|Roks|106|2|2||4.5|1
70|Čiekuri|Prāta Vētra|LV|BV|Roks|118|4|3||4|1
71|Kaķēns|Prāta Vētra|LV|A|Roks||4|3||3.5|1
72|Rakešu zinātne||LV|A|Roks||4|3||3.5|1
73|Dani California|Red Hot Chili Peppers|EN|AV|Alternatīvais roks|96|4|3||4.5|1
74|How You Remind Me|Nickelback|EN|A|Alternatīvais roks|~86|3|2|1|4|1
75|Learn to Fly|Foo Fighters|EN|A|Alternatīvais roks|~136|4|3||4|1
76|Song 2|Blur|EN|A|Alternatīvais roks|~130|5|4|1|2|1
77|Leila|Dons|LV|A|Roks||3|3||3.5|2
78|Basket Case|Green Day|EN|A|Panks|~170|5|4|1|3|2
79|Fairytale Gone Bad|Sunrise Avenue|EN|A|Poproks|~123|4|3||3.5|2
80|In the Shadows|The Rasmus|EN|A|Alternatīvais roks|~106|4|3|1|4|2
81|Beggin’|Måneskin|EN|A|Roks|~134|5|4|1|3.5|2
82|Seven Nation Army|The White Stripes|EN|A|Alternatīvais roks|~124|5|4|1|4|2
83|By the Way|Red Hot Chili Peppers|EN|A|Alternatīvais roks|124|5|3||3.5|2
84|Es karājos tavā bizē|Līvi|LV|AV|Roks||3|3||4|2
85|Ghostbusters|The Rasmus versija|EN|AB|Roks|126|4|4||4|2
86|Supermeitenes|Imants Babītis|LV|AB|Roks|124|4|4||3.5|2
87|Highway to Hell|AC/DC|EN|AV|Klasiskais roks|116|5|4||3.5|2
88|All You Need Is Love|The Beatles|EN|B|Pop|96|2|2||4|2
89|Balle Baložos|Jātnieki|LV|B|Rokenrols|172|5|5||3|2
90|Bed of Roses|Bon Jovi|EN|B|Lēna|168|2|1||6|2
91|Cheating|John Newman|EN|B|Pop|126|4|4||4|2
92|Debesis iekrita|Prāta Vētra un Musiqq|LV|B|Pop|138|3|3||4|2
93|Everything|Michael Bublé|EN|B|Pop|122|2|3||3.5|2
94|Get Lucky|Daft Punk|EN|B|Disko|114|4|5||4|2
95|Glāze piena|Jānis Stībelis|LV|B|Fanks|96|3|4||3.5|2
96|Kissing Strangers|DNCE|EN|B|Pop|120|4|4||3.5|2
97|L-O-V-E|Nat King Cole|EN|B|Svings|138|2|3||2.5|2
98|Love Never Felt So Good|Michael Jackson un Justin Timberlake|EN|B|Disko|118|4|5||4|2
99|Miglas rīts|Intars Busulis|LV|B|Pop|136|3|3||4|2
100|Ob-La-Di, Ob-La-Da|The Beatles|EN|B|Pop|114|3|4||3|2
101|Pašu dārgāko|Prāta Vētra|LV|B|Poproks|158|3|3||4|2
102|Perfect|Ed Sheeran|EN|B|Lēna|190|1|2||4.5|2
103|Rude|Magic!|EN|B|Regejs|146|3|4||3.5|2
104|Sugar|Maroon 5|EN|B|Pop|122|4|5||4|2
105|Superstition|Stevie Wonder|EN|B|Fanks|100|4|5||4.5|2
106|Tepat|Dons|LV|B|Pop|96|3|3||4|2
107|Zemenes|Apvedceļš|LV|B|Pop|144|4|4|1|3.5|2
108|Meitene ar kallu ziediem|Credo|LV|B|Lēna|116|2|2||4|2
109|Viss nāk un aiziet tālumā|Raimonds Pauls|LV|B|Šlāgeris|116|2|3||3.5|2
110|Vēstule no Sorento|Raimonds Pauls|LV|B|Valsis|200|2|3||3.5|2
111|Nepārmet man|Bet Bet|LV|B|Pop|96|2|3||4|2
112|Grieze|Raimonds Pauls|LV|B|Svings|170|3|4||3|2
113|Par rozēm|Jumprava|LV|B|Lēna|120|2|2||4|2
114|Always on My Mind|Elvis Presley|EN|B|Lēna|90|1|2||3.5|2
115|Nedalāmā|Uldis Marhilēvičs|LV|B|Pop|146|3|3||3.5|2
116|Bez puišiem nevar|DFE un Jenny May|LV|B|Roks|132|4|4||3.5|2
117|Dzīve izdodas|Musiqq|LV|B|Disko|120|4|4||3.5|2
118|Rozā|Normunds Rutulis|LV|B|Disko|128|4|4||3.5|2
119|Smaids|Gain Fast|LV|B|Lēna|96|2|2||4|2
120|Pilsētā, kurā piedzimst vējš|Liepājas brāļi|LV|B|Šlāgeris|140|3|4||3.5|2
121|Genoveva|Žoržs Siksna|LV|B|Šlāgeris|150|3|4||3|2
122|Autodziesma|Raimonds Pauls|LV|B|Pop|114|3|4||3|2
123|Nenāciet klāt man rudenī|Raimonds Pauls|LV|B|Pop|120|3|3||3.5|2
124|Maziņā neziņā|Juku Jukām|LV|B|Pop|118|3|4||3.5|2
125|Pakur, pakur uguntiņu|Imants Kalniņš|LV|B|Šlāgeris|170|3|4||3|2
126|Rasa|Raimonds Pauls|LV|B|Valsis|200|2|3||3.5|2
127|Nāk nakts|Metronoms|LV|B|Roks|170|4|4||3.5|2
128|Dzērvenīte|Credo|LV|B|Fanks|120|4|4||3.5|2
129|As Long As You Love Me|Backstreet Boys|EN|B|Pop|100|3|3||3.5|2
130|Vakara vējā|Bet Bet|LV|B|Lēna|77|1|2||4|2
131|She’s the One|Robbie Williams|EN|B|Lēna|80|1|2||4|2
132|(Everything I Do) I Do It for You|Bryan Adams|EN|B|Lēna|130|1|2||4.5|2
133|Kā senā dziesmā (Šai rudenī)|Remix|LV|B|Lēna|134|2|2||4|2
134|Mēmā dziesma|Raimonds Pauls|LV|B|Šlāgeris|76|2|2||3.5|2
135|Unchain My Heart|Joe Cocker|EN|B|Klasiskais roks|118|4|4||4|2
136|Rockin’ All Over the World|Status Quo|EN|B|Klasiskais roks|132|5|5||3.5|2
137|Vecpiebalgas ūdensrozes||LV|B|Svings|146|2|3||3.5|2
138|Vēju stundā|Raimonds Pauls|LV|B|Valsis|97|2|3||3.5|2
139|Vēstules|Otra Puse|LV|B|Pop|100|3|3||3.5|2
140|Les Champs-Élysées|Joe Dassin|FR|B|Šlāgeris|113|3|4||3|2
141|Comme d’habitude|Claude François|FR|B|Lēna|85|1|1||4|2
142|Margarita|Raimonds Pauls|LV|B|Šlāgeris|96|2|3||3.5|2
143|Ak vai man dien|Jānis Stībelis|LV|B|Pop||3|4||3.5|2
144|Follow Me|Uncle Kracker|EN|B|Pop|108|3|3||3.5|2
145|Give It Up|KC & The Sunshine Band|EN|B|Disko|124|5|5||4|2
146|Give Me Your Heart Tonight|Shakin’ Stevens|EN|B|Rokenrols|128|3|4||3|2
147|Hey Girl (Hey Boy)|Marija Naumova|EN|B|Pop|202|4|4||3|2
148|I’m Ready|Bryan Adams|EN|B|Klasiskais roks|142|3|3||4|2
149|O, kādi zēni|DFE un Jenny May|LV|B|Pop||4|4||3.5|2
150|Pēdējā vēstule|Dons|LV|B|Lēna|93|2|2||4|2
151|Pilots Tims|Prāta Vētra|LV|B|Poproks|119|3|3||4|2
152|Rock Around the Clock|Bill Haley|EN|B|Rokenrols|182|5|5||2.5|2
153|To Love Somebody|Michael Bolton versija|EN|B|Lēna|90|2|2||4|2
154|Tu esi vējš|Bet Bet|LV|B|Lēna|92|2|2||4|2
155|Say Something|Justin Timberlake|EN|B|Pop|97|3|3||4.5|2
156|In My Blood|Shawn Mendes|EN|B|Poproks||3|2||3.5|2
157|Alumīnija cūka|Labvēlīgais Tips|LV|B|Šlāgeris||4|4||3.5|2
158|Meitene zeltene|Līvi|LV|B|Roks||3|3||4|2
159|Ziņģe par bailēm|Līvi|LV|B|Roks||3|3||4|2
160|New York, New York|Frank Sinatra|EN|B|Svings|108|3|3||3.5|2
161|Fascination|Nat King Cole|EN|B|Valsis|84|1|3||2.5|2
162|Kurpniekzeļļi|Čikāgas piecīši|LV|B|Šlāgeris||4|4||3|2
163|Ko tu, puika, stīvi maliņā|Credo|LV|B|Pop||4|4||3.5|2
164|Kad tevis nav klāt|Chilli|LV|B|Pop||3|3||3.5|2
165|Ķiršu lietus|Nora Bumbiere|LV|B|Lēna|90|2|2||3.5|2
166|Sens ir tas stāsts|Raimonds Pauls|LV|B|Lēna||2|2||3.5|2
167|Vēl ir laiks|Mirdza Zīvere|LV|B|Pop||3|3||3.5|2
168|Dzeltenās kurpes|Igo|LV|B|Pop||3|4||3.5|2
169|Aizvējā|Bet Bet|LV|B|Lēna||2|2||4|2
170|Brīži|Gain Fast|LV|B|Pop||3|3||4|2
171|Ripoja akmens|Andris Ērglis|LV|B|Pop||3|3||3.5|2
172|Deģenerāts|Prāta Vētra|LV|B|Poproks||4|3||3.5|2
173|Viena zvaigzne|Kantoris 04|LV|B|Šlāgeris||3|4||3.5|2
174|Ein Stern|DJ Ötzi & Nik P.|DE|B|Šlāgeris||3|4||3.5|2
175|Hero|Enrique Iglesias|EN|B|Lēna||1|2||4.5|2
176|Būt tev klāt|Mārtiņa dziesma|LV|B|Lēna||2|2||3.5|2
177|Laid lai iet (Varbūt kaut kur)|Līvi|LV|B|Roks||3|3||4|2
178|Nāc dejot|Linga|LV|B|Disko||4|5||3.5|2
179|Par nesatikšanos|Ingus Pētersons|LV|B|Lēna||2|2||4|2
180|Pie dzintara jūras||LV|B|Šlāgeris||2|3||3.5|2
181|Strēlniece|Re:public|LV|B|Roks||4|3||3.5|2
182|Svētki ledus pilī||LV|B|Šlāgeris||3|3||3.5|2
183|Trīs runči|Raimonds Pauls|LV|B|Šlāgeris||3|4||3|2
184|Gatves deja||LV|B|Tautas||2|3|x|4|2
`.trim().split('\n').map(function (line) {
  var c = line.split('|');
  return { id: +c[0], t: c[1], a: c[2], lang: c[3], prog: c[4], style: c[5],
    bpm: parseInt(c[6].replace('~', ''), 10) || 0, est: c[6].charAt(0) === '~',
    e: +c[7], d: +c[8], hit: c[9] === '1', manual: c[9] === 'x', min: +c[10], tier: +c[11] };
});
