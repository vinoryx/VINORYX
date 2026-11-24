/* VINORYX R5.10.18 — user-provided Group 1 store ledger, without staff records.
 * The parallel source lists were joined by store ID and agree on all 145 stores.
 * ledgerCode preserves the mixed source "STATE" column; it is not a tax state.
 * Blank DMS regions stay missing. Geography and neighboring rows never fill them.
 */
(function vinoryxStoreDirectory() {
'use strict';
if (globalThis.VXStoreDirectory) return;
const rows = [
  {
    "id": "1",
    "name": "Bob Howard Buick/GMC (Automall)",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "BH",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "2",
    "name": "Bob Howard Chevrolet",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "BH",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "3",
    "name": "Bob Howard Toyota",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "BH",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "4",
    "name": "Bob Howard Honda",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "BH",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "5",
    "name": "Bob Howard Chrysler Jeep Dodge",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "BH",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "6",
    "name": "Bob Howard Nissan",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "BH",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "7",
    "name": "Southpointe Chevrolet",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "BH",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "13",
    "name": "Southpointe CJD",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "BH",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "17",
    "name": "BMW of Tulsa",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "OK",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "18",
    "name": "Bob Howard Acura",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "OK",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "19",
    "name": "Bob Howard Hyundai",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "OK",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "20",
    "name": "SouthPointe Honda",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "OK",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "51",
    "name": "Baron BMW",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "KS",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "53",
    "name": "Shawnee Mission Kia",
    "region": "Howard",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "KS",
    "dmsRegion": "Howard (OK25, KS50) [C133043]",
    "dmsCodes": [
      "OK25",
      "KS50"
    ],
    "dmsAccount": "C133043"
  },
  {
    "id": "101",
    "name": "Sterling McCall Toyota",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SM",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "102",
    "name": "Sterling McCall Lexus",
    "aliases": ["Lexus Southwest Houston", "Lexus Southwest Housten"],
    "aliasSource": "Owner-confirmed Darwin dealership alias for store 102",
    "aliasVerifiedAt": "2026-11-20",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SM",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "103",
    "name": "Lexus of Clear Lake",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SM",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "104",
    "name": "Sterling McCall Acura",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SM",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "105",
    "name": "Sterling McCall Honda",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SM",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "106",
    "name": "Fort Bend Toyota",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SM",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "107",
    "name": "Sterling McCall Nissan",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SM",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "108",
    "name": "Advantage BMW Midtown",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SM",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "109",
    "name": "Advantage BMW Mini Clear Lake",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SM",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "115",
    "name": "Sterling McCall Hyundai",
    "aliases": ["Sterling Hyundai"],
    "aliasSource": "Owner-reported Darwin dealership name for store 115",
    "aliasVerifiedAt": "2026-11-23",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "116",
    "name": "Sterling McCall Restoration Center",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "117",
    "name": "Sterling McCall Ford",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "118",
    "name": "Sterling McCall Collision Center Jersey Vill.",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "119",
    "name": "Sterling McCall Cadillac",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "123",
    "name": "Sterling McCall Buick GMC",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "124",
    "name": "Mercedes Benz Clear Lake",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "125",
    "name": "Sterling McCall Chevrolet",
    "displayName": "Group 1 Chevrolet Spring",
    "aliases": ["Group 1 Chevrolet Spring"],
    "aliasSource": "https://www.group1chevroletspring.com/about-us/group-1-rebrand/",
    "aliasVerifiedAt": "2026-11-19",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "127",
    "name": "Acura of Sugarland",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "128",
    "name": "Geneis of SW Houston",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "129",
    "name": "Beck&Masten Buick GMC",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "130",
    "name": "Beck&Masten Buick GMC Gulf Freeway",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "131",
    "name": "Beck&Masten Kia",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "132",
    "name": "Beck&Masten Coastal Bend",
    "region": "McCall",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "McCall (TX500) [C143091]",
    "dmsCodes": [
      "TX500"
    ],
    "dmsAccount": "C143091"
  },
  {
    "id": "151",
    "name": "BMW of Columbia",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SC",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "153",
    "name": "Toyota of Rock Hill",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SC",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "155",
    "name": "Hilton Head BMW",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SC",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "156",
    "name": "Mercedes-Benz Hilton Head",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SC",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "157",
    "name": "Hilton Head Honda",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "SC",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "176",
    "name": "BMW Mini of Annapolis",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MD",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "177",
    "name": "Toyota of Bowie",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MD",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "178",
    "name": "Toyota Certified at Cap Plaza",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MD",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "179",
    "name": "Kia of Bowie",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MD",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "180",
    "name": "Honda Ownings Mills",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MD",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "181",
    "name": "Honda Greenbelt",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MD",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "182",
    "name": "College Park Hyundai",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MD",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "202",
    "name": "Bohn Bros Toyota",
    "region": "",
    "regionConflict": false,
    "regionStatus": "missing",
    "ledgerCode": "BN",
    "dmsRegion": "",
    "dmsCodes": [],
    "dmsAccount": ""
  },
  {
    "id": "209",
    "name": "Honda of Slidell",
    "region": "",
    "regionConflict": false,
    "regionStatus": "missing",
    "ledgerCode": "LA",
    "dmsRegion": "",
    "dmsCodes": [],
    "dmsAccount": ""
  },
  {
    "id": "233",
    "name": "Pat Peck Honda",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MS",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "251",
    "name": "World Toyota",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "GA",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "253",
    "name": "Jim Tidwell Ford",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "GA",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "258",
    "name": "Mercedes-Benz of Augusta",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "GA",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "259",
    "name": "Rivertown Ford",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "GA",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "261",
    "name": "Rivertown Toyota",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "GA",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "263",
    "name": "Rivertown Buick GMC",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "GA",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "264",
    "name": "Rivertown Subaru of Columbus",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "GA",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "266",
    "name": "Mercedes-Benz of Buckhead",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "GA",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "301",
    "name": "Ira Toyota Danvers",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "302",
    "name": "Ira Lexus",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "304",
    "name": "Ira Subaru",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "312",
    "name": "Ira Audi",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "315",
    "name": "BMW of Stratham",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "IR",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "316",
    "name": "Ira Toyota of Manchester",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "IR",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "319",
    "name": "Ira Toyota of Hyannis",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "320",
    "name": "Ira Toyota of Orleans",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "321",
    "name": "Ira Acura Westwood",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "322",
    "name": "Audi Westwood",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "323",
    "name": "BMW of Norwood",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "324",
    "name": "BMW South Shore/South Shore Mini",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "327",
    "name": "Ira Ford Auburn",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "330",
    "name": "Land Rover Hanover",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "331",
    "name": "Ira Mazda",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "332",
    "name": "Mercedes-Benz of Westwood",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "333",
    "name": "Mercedes-Benz of Hanover",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "334",
    "name": "Porsche Westwood",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "337",
    "name": "Ira Volvo Cars South Shore",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MA",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "338",
    "name": "Mercedes-Benz of Manchester",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "NH",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "339",
    "name": "Subaru of Manchester",
    "region": "North East",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "NH",
    "dmsRegion": "North East (MA300) [C134341]",
    "dmsCodes": [
      "MA300"
    ],
    "dmsAccount": "C134341"
  },
  {
    "id": "403",
    "name": "Dallas Dodge",
    "region": "",
    "regionConflict": false,
    "regionStatus": "missing",
    "ledgerCode": "KZ",
    "dmsRegion": "",
    "dmsCodes": [],
    "dmsAccount": ""
  },
  {
    "id": "404",
    "name": "Rockwall Ford",
    "region": "South Central",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "KZ",
    "dmsRegion": "South Central (TX400) [C211092]",
    "dmsCodes": [
      "TX400"
    ],
    "dmsAccount": "C211092"
  },
  {
    "id": "405",
    "name": "Rockwall CJD",
    "region": "South Central",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "KZ",
    "dmsRegion": "South Central (TX400) [C211092]",
    "dmsCodes": [
      "TX400"
    ],
    "dmsAccount": "C211092"
  },
  {
    "id": "409",
    "name": "BMW Mini of Arlington",
    "region": "South Central",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "South Central (TX400) [C211092]",
    "dmsCodes": [
      "TX400"
    ],
    "dmsAccount": "C211092"
  },
  {
    "id": "411",
    "name": "Audi Grapevine",
    "region": "South Central",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "South Central (TX400) [C211092]",
    "dmsCodes": [
      "TX400"
    ],
    "dmsAccount": "C211092"
  },
  {
    "id": "412",
    "name": "Audi Fort Worth",
    "region": "South Central",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "South Central (TX400) [C211092]",
    "dmsCodes": [
      "TX400"
    ],
    "dmsAccount": "C211092"
  },
  {
    "id": "413",
    "name": "Denton CJDR",
    "region": "South Central",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "South Central (TX400) [C211092]",
    "dmsCodes": [
      "TX400"
    ],
    "dmsAccount": "C211092"
  },
  {
    "id": "414",
    "name": "Denton Mazda",
    "region": "South Central",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "South Central (TX400) [C211092]",
    "dmsCodes": [
      "TX400"
    ],
    "dmsAccount": "C211092"
  },
  {
    "id": "451",
    "name": "RoundTreee Ford",
    "region": "South Central",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "LA",
    "dmsRegion": "South Central (TX400) [C211092]",
    "dmsCodes": [
      "TX400"
    ],
    "dmsAccount": "C211092"
  },
  {
    "id": "452",
    "name": "Mercedes-Benz of Shreveport",
    "region": "South Central",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "LA",
    "dmsRegion": "South Central (TX400) [C211092]",
    "dmsCodes": [
      "TX400"
    ],
    "dmsAccount": "C211092"
  },
  {
    "id": "477",
    "name": "Ira Ford Saco",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "ME",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "478",
    "name": "Ira Honda - Saco",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "ME",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "479",
    "name": "Mercedes-Benz of Scarborough",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "ME",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "480",
    "name": "Ira Toyota Saco",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "ME",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "501",
    "name": "Maxwell Ford",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "505",
    "name": "Round Rock Nissan",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "506",
    "name": "Town North Nissan",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "508",
    "name": "Freedom Chevrolet",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "MX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "511",
    "name": "BMW Mini of El Paso",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "512",
    "name": "VW of Alamo Heights",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "513",
    "name": "Kia of South Austin",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "514",
    "name": "Mercedes Benz of Boerne",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "515",
    "name": "Mercedes Benz of Georgetown",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "516",
    "name": "Cedar Park Nissan",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "517",
    "name": "Fernandez Honda",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "518",
    "name": "Toyota of North Austin",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "519",
    "name": "Mercedes Benz of South Austin",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "520",
    "name": "Group 1 Hyundai North Austin",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "531",
    "name": "Shamaley Ford",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "532",
    "name": "Shamaley Buick GMC",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "533",
    "name": "Porsche El Paso",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "534",
    "name": "Jaguar Land Rover of Albuquerque",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "NM",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "535",
    "name": "Land Rover of Santa Fe",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "NM",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "536",
    "name": "Audi El Paso",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "537",
    "name": "Subaru El Paso",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "538",
    "name": "Sandia BMW Mini",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "NM",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "540",
    "name": "Santa Fe BMW Mini",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "NM",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "542",
    "name": "Lexus of Albuquerque",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "NM",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "543",
    "name": "Lexus of Santa Fe",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "NM",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "544",
    "name": "Sandia Toyota",
    "region": "Southwest",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "NM",
    "dmsRegion": "Southwest (TX525) [C135277]",
    "dmsCodes": [
      "TX525"
    ],
    "dmsAccount": "C135277"
  },
  {
    "id": "551",
    "name": "World Ford Pensacola",
    "region": "Southeast",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "FL",
    "dmsRegion": "Southeast (250, 260, 550) [C133248]",
    "dmsCodes": [
      "250",
      "260",
      "550"
    ],
    "dmsAccount": "C133248"
  },
  {
    "id": "555",
    "name": "Honda of Bay County",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "FL",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "556",
    "name": "VW of Panama City",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "FL",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "558",
    "name": "Audi North Miami",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "FL",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "559",
    "name": "Estero Bay Chevrolet",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "FL",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "560",
    "name": "Lexus of Fort Myers",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "FL",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "561",
    "name": "Acura of Fort Myers",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "FL",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "582",
    "name": "BMW of Mobile",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "AL",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "601",
    "name": "Messer Ford Lincoln Amarillo",
    "region": "North Texas",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "North Texas (TX600) [C210551]",
    "dmsCodes": [
      "TX600"
    ],
    "dmsAccount": "C210551"
  },
  {
    "id": "603",
    "name": "Messer Ford Lubbock",
    "region": "North Texas",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "North Texas (TX600) [C210551]",
    "dmsCodes": [
      "TX600"
    ],
    "dmsAccount": "C210551"
  },
  {
    "id": "604",
    "name": "Messer VW",
    "region": "North Texas",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "North Texas (TX600) [C210551]",
    "dmsCodes": [
      "TX600"
    ],
    "dmsAccount": "C210551"
  },
  {
    "id": "605",
    "name": "Messer Toyota",
    "region": "North Texas",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "North Texas (TX600) [C210551]",
    "dmsCodes": [
      "TX600"
    ],
    "dmsAccount": "C210551"
  },
  {
    "id": "606",
    "name": "Messer Kia",
    "region": "North Texas",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "North Texas (TX600) [C210551]",
    "dmsCodes": [
      "TX600"
    ],
    "dmsAccount": "C210551"
  },
  {
    "id": "607",
    "name": "Messer Hyundai",
    "region": "North Texas",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "North Texas (TX600) [C210551]",
    "dmsCodes": [
      "TX600"
    ],
    "dmsAccount": "C210551"
  },
  {
    "id": "611",
    "name": "Messer Chevrolet",
    "region": "North Texas",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "TX",
    "dmsRegion": "North Texas (TX600) [C210551]",
    "dmsCodes": [
      "TX600"
    ],
    "dmsAccount": "C210551"
  },
  {
    "id": "712",
    "name": "Folsom Lake Toyota",
    "region": "West",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "CA",
    "dmsRegion": "West (CA700) [C137585]",
    "dmsCodes": [
      "CA700"
    ],
    "dmsAccount": "C137585"
  },
  {
    "id": "715",
    "name": "Miller Toyota of Anaheim",
    "region": "West",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "CA",
    "dmsRegion": "West (CA700) [C137585]",
    "dmsCodes": [
      "CA700"
    ],
    "dmsAccount": "C137585"
  },
  {
    "id": "724",
    "name": "Capitol City Honda",
    "region": "West",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "CA",
    "dmsRegion": "West (CA700) [C137585]",
    "dmsCodes": [
      "CA700"
    ],
    "dmsAccount": "C137585"
  },
  {
    "id": "727",
    "name": "Newport Lexus",
    "region": "West",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "CA",
    "dmsRegion": "West (CA700) [C137585]",
    "dmsCodes": [
      "CA700"
    ],
    "dmsAccount": "C137585"
  },
  {
    "id": "728",
    "name": "Tustin Lexus",
    "region": "West",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "CA",
    "dmsRegion": "West (CA700) [C137585]",
    "dmsCodes": [
      "CA700"
    ],
    "dmsAccount": "C137585"
  },
  {
    "id": "756",
    "name": "Rockville Centre GMC",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "NY",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "784",
    "name": "Boardwalk Honda",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "NJ",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "785",
    "name": "BMW of Atlantic City",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "NJ",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  },
  {
    "id": "787",
    "name": "Elite Acura",
    "region": "North Atlantic",
    "regionConflict": false,
    "regionStatus": "confirmed",
    "ledgerCode": "NJ",
    "dmsRegion": "North Atlantic (NJ780) [C210651]",
    "dmsCodes": [
      "NJ780"
    ],
    "dmsAccount": "C210651"
  }
];
for (const row of rows) { Object.freeze(row.dmsCodes); if (row.aliases) Object.freeze(row.aliases); Object.freeze(row); }
globalThis.VXStoreDirectory = Object.freeze({
  version: '5.10.18',
  source: 'user-provided Group 1 store ledger',
  sourceLibraryFileId: 'libfile_e462de53312481918f98eaab5de608c4',
  sourceDate: '2026-11-19',
  sourceSha256: '4a67e16011ee23d426aafebc9d35e91ff52c2a91f14f2e42a4ec85270a304743',
  count: rows.length,
  unresolvedCount: 3,
  unresolvedStoreIds: Object.freeze(['202', '209', '403']),
  rows: Object.freeze(rows)
});
})();
