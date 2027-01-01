"use strict";
/* Runs the exact engine block that ships inside index.html. No installs: node --test tests/engine.test.js */
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("fs"),path=require("path");
const html=fs.readFileSync(path.join(__dirname,"..","index.html"),"utf8");
const mod={exports:{}};new Function("module",/<script id="engine">([\s\S]*?)<\/script>/.exec(html)[1])(mod);
const E=mod.exports,NOW=new Date(2027,0,1);
function go(csv,o){const d=E.load(csv),m=E.autoMap(d),r=E.run(d,m,Object.assign({now:NOW},o));assert.ok(r.balanced,"rows must add up");return Object.assign(r,{d,m});}
const ph=x=>E.phone(x).v||E.phone(x).why;

test("phones become +1 numbers",()=>{for(const p of ["(210) 555-0142","1-210-555-0142","210.555.0142","+1 210 555 0142","2105550142.0","2.105550142E9"])assert.equal(ph(p),"+12105550142",p);});
test("extensions never run into the number",()=>{assert.deepEqual([E.phone("210.555.0144 x12").v,E.phone("210.555.0144 x12").ext],["+12105550144","12"]);});
test("numbers Excel rounded are refused, not invented",()=>assert.match(ph("2.10555E+09"),/Excel rounded/));
test("bad phones are refused",()=>{for(const p of ["555-0199","1115550142","210555014","0000000000","2222222222","9115550142","2109110142","03/04/1961"])assert.equal(E.phone(p).ok,false,p);});
test("international numbers keep their country",()=>{assert.equal(ph("+44 20 7946 0958"),"+442079460958");assert.equal(ph("0044 20 7946 0958"),"+442079460958");});
test("two phones in one cell",()=>{const r=go("First Name,Phone\nAnn,210-555-0146 / 830-555-0147");assert.equal(r.ready[0].f.Phone,"+12105550146");assert.equal(r.ready[0].f["Additional Phone"],"+18305550147");});
test("mobile and phone columns do not collide",()=>{const r=go("First Name,phone_number,cell\nAnn,2105550111,2105550112");assert.equal(r.ready[0].f.Phone,"+12105550112");assert.equal(r.ready[0].f["Additional Phone"],"+12105550111");});

test("names",()=>{const n=s=>{const x=E.splitName(s);return x.first+"|"+x.last;};
  assert.equal(n("MARIA DE LA CRUZ"),"Maria|De La Cruz");assert.equal(n("Smith, John A"),"John|Smith");assert.equal(n("John & Mary Smith"),"John|Smith");
  assert.equal(n("john o'brien"),"John|O'Brien");assert.equal(n("SEAN MCDONALD"),"Sean|McDonald");assert.equal(n("John Smith, Jr."),"John|Smith Jr.");assert.equal(E.cased("JOSÉ"),"José");});
test("a business in the name field becomes the company",()=>{const f=go("Name,Phone\nRIVER CITY TRUCKING LLC,2105550133").ready[0].f;assert.equal(f.Company,"RIVER CITY TRUCKING LLC");assert.equal(f["First Name"],"");});
test("emails: typos are flagged, never silently rewritten",()=>{assert.equal(E.email(" ADA@Example.COM ").v,"ada@example.com");assert.match(E.email("dan@gmial.com").why,/gmail\.com/);assert.equal(E.email("dan@gmail.com").ok,true);
  const f=go("First Name,Phone,Email\nDan,2105550111,dan@gmial.com").ready[0].f;assert.equal(f.Email,"");assert.match(f.Notes,/dan@gmial\.com/);});
test("ZIPs",()=>{assert.equal(E.zipOf("2139","MA"),"02139");assert.equal(E.zipOf("2139","TX"),"2139");assert.equal(E.zipOf("782491234"),"78249-1234");assert.equal(E.zipState("78249"),"TX");assert.equal(E.zipState("06390"),"NY");});
test("dates",()=>{const u=(v,o)=>{const d=E.dateOf(v,Object.assign({now:NOW},o));return d&&E.us(d);};
  assert.equal(u("3/4/61"),"03/04/1961");assert.equal(u("1958-11-02"),"11/02/1958");assert.equal(u("Mar 4, 1961"),"03/04/1961");assert.equal(u("22344"),"03/04/1961");assert.equal(u("1955-02-30"),null);});
test("one day-first birthday makes the whole column day first",()=>{const r=go("First Name,Phone,DOB\nAnn,2105550111,25/12/1960\nBob,2105550112,03/04/1961");assert.equal(r.ready[1].f["Date of Birth"],"04/03/1961");});

test("duplicates merge and keep both rows' data",()=>{const r=go("First Name,Phone,Email,City\nAnn,2105550111,,\nAnn,+1 210 555 0111,ann@x.com,Austin\nAnn,(210) 555-0111,,Dallas");
  assert.equal(r.ready.length,1);assert.equal(r.merged,2);assert.equal(r.ready[0].f.Email,"ann@x.com");assert.match(r.ready[0].f.Notes,/City Dallas/);});
test("two people on one phone are not merged",()=>{const r=go("First Name,Last Name,Phone\nAnn,Lee,2105550111\nBob,Lee,2105550111");assert.equal(r.merged,0);assert.equal(r.ready.length,1);assert.match(r.review[0].why,/Same phone as row 2/);});
test("an opt-out follows the phone and the email",()=>{const r=go("First Name,Phone,Email,SMS Opt Out\nAnn,2105550111,,no\nAnn,2105550111,ann@x.com,yes\nBob,2105550112,ann@x.com,\nCy,2105550113,cy@x.com,no");
  assert.deepEqual(r.ready.map(x=>x.f["First Name"]),["Cy"]);assert.equal(r.stop.length,2);});
test("every opt-out column counts",()=>{const r=go("First Name,Phone,DND,Email Opt Out\nAnn,2105550111,no,yes\nBob,2105550112,no,no");assert.equal(r.stop.length,1);});
test("a status of DNC is an opt-out, a scrub date is not",()=>{const r=go("First Name,Phone,Status,DNC Scrub Date\nAnn,2105550111,DNC,1/1/2026\nBob,2105550112,new,1/1/2026");assert.equal(r.stop.length,1);assert.equal(r.ready.length,1);});
test("shifted rows go to review",()=>{const r=go("Name,Phone,Email\n2026-06-18 10:22:01,Ann Lee,2105550111\nAnn,2105550112,a@x.com,extra");assert.equal(r.review.length,2);});
test("licensed states",()=>{const r=go("First Name,Phone,State,Zip\nA,2105550111,TX,78249\nB,2105550112,Ohio,43004\nC,2105550113,,\nD,2105550114,TX,43004\nE,2105550115,,78249",{states:["TX"]});
  assert.deepEqual(r.ready.map(x=>x.f["First Name"]),["A","E"]);assert.equal(r.out.length,1);assert.equal(r.review.length,2);});
test("priority",()=>{const r=go("First Name,Phone,Notes,Last Contact\nC,2105550111,,1/1/2025\nW,2105550112,,11/1/2026\nH,2105550113,wants quote,12/20/2026");assert.deepEqual(r.ready.map(x=>x.pri),["HOT","WARM","COLD"]);});
test("private numbers are masked in every file",()=>{const d="First Name,Phone,SSN,Notes\nAnn,2105550111,123-45-6789,ssn 123-45-6789 card 4111 1111 1111 1111\nBob,555,987654321,x",r=go(d);
  const all=E.contacts(r.ready)+E.reviewCSV(r.review,r.d)+E.logCSV(r.log);assert.doesNotMatch(all,/123-45|12345|98765|4111/);});
test("no header row, semicolons, quotes, line breaks",()=>{const r=go("Ann Lee;2105550111;ann@x.com;TX\n\"Ray, Bob\";2105550112;bob@x.com;OH");assert.equal(r.ready[1].f["Last Name"],"Ray");assert.equal(r.ready[1].f.State,"OH");
  assert.match(go('First Name,Phone,Notes\r\nAnn,2105550111,"line one\nline ""two"""\r\n').ready[0].f.Notes,/line one\nline "two"/);});
test("old Excel encoding reads correctly",()=>assert.equal(E.decode(Uint8Array.from([74,111,115,233]).buffer),"José"));
test("formulas cannot run from the cleaned file",()=>assert.match(E.contacts(go('First Name,Phone\n"=HYPERLINK(1)",2105550111').ready),/'=/));
test("10,000 row parts",()=>assert.deepEqual(E.parts(Array(20001).fill(0),10000).map(p=>p.length),[10000,10000,1]));

test("500 random messy files: rows add up, no repeats, no opt-outs leak",()=>{let s=7;const R=n=>(s=(s*48271)%2147483647)%n,P=a=>a[R(a.length)];
  for(let k=0;k<500;k++){const L=["Name,Phone,Email,Home Phone,State,Zip,DND,Notes"],opt=new Set();
    for(let i=0;i<40;i++){const p=P(["","555","(210) 555-01"+(10+R(12)),"21055501"+(10+R(12))]),e=P(["","bad@","u"+R(12)+"@x.com"]),hp=P(["","","210-555-01"+(10+R(12))]),dn=P(["","","","no","yes","maybe"]);
      if(dn==="yes")[p,hp].forEach(x=>{const y=E.phone(x);if(y.ok)opt.add(y.v);});
      L.push([P(["","Ann Lee","A Lee","Bob Lee","BOB LEE","Cy"]),p,e,hp,P(["","TX","Ohio","zz"]),P(["","78249","43004","2139"]),dn,P(["","hi","do not call"])].join(","));}
    const r=go(L.join("\n"),{states:k%2?["TX"]:[]});
    for(const c of ["Phone","Email"]){const v=r.ready.map(x=>x.f[c]).filter(Boolean);assert.equal(new Set(v).size,v.length,"repeat "+c);}
    r.ready.concat(r.out).forEach(x=>x.phones.forEach(p=>assert.ok(!opt.has(p),"opted-out phone leaked")));
    const rows=[].concat(...[r.ready,r.out,r.stop,r.review.map(q=>q.x)].map(l=>[].concat(...l.map(x=>x.rows))));assert.equal(new Set(rows).size,r.total,"every row lands once");}});
