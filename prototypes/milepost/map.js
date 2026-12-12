const mapData = (() => {
  const north = "M0 0H920V123L883 128 849 143 821 165 790 173 762 160 730 167 703 186 671 178 645 190 623 208 585 216 567 200 546 198 530 208 522 219 500 224 474 213 450 207 420 220 398 226 361 213 336 228 302 227 275 213 252 221 217 216 195 228 167 221 138 235 113 229 85 246 63 269 44 265 30 279 0 287Z";
  const south = "M0 468 46 452 85 442 115 438 151 450 180 456 208 447 245 432 267 416 291 412 322 422 343 405 359 415 381 407 399 393 420 390 439 382 463 392 495 391 520 375 551 371 582 364 615 358 647 361 675 349 713 348 747 341 785 345 825 338 866 332 892 337 920 326V560H0Z";
  const coastFeatures = [
    "M0 0h437l-28 56-9 44-42 23-48 32-22 36-36 17-39-5-28 13-38-6-37 17-18-6-44 21-48 35Z",
    "M158 0h233l-5 39-48 42-54 15-31 22-49 12-55-10-30 19-21-8-19-26L102 63Z",
    "M433 0h198l-17 36-29 23-36 17-16 49-21 35-30 15-34-16-14-23 10-29 20-30-26-35Z",
    "M605 114l27-38 42 1 30 19 3 44-30 33-34 3-32 22-39 3 4-20 17-24Z",
    "M0 496 70 469l71-4 53 9 64-19 32-31 54 7 32 2 29-25 45-11 38 19 74-19 31 11-68 42-43 70-30 40H0Z",
    "M203 477l57-22 36-23 47 6 41-1 24-18 34 6 27 24-23 40-47 32-10 39H154Z"
  ];
  const minor = [
    "M-40 208C42 226 68 179 131 177S235 199 289 167 354 140 375 144",
    "M-20 158C30 171 81 125 139 126S211 149 255 130 291 99 344 119 382 105 416 89",
    "M-18 99C41 110 79 74 118 75S206 115 251 86 315 54 349 58 381 29 410 11",
    "M-9 250C28 260 65 218 103 209S168 201 183 183 193 156 230 142 271 103 276 79 297 30 333 -10",
    "M89 241c16-28 14-60 27-88s39-43 44-82-16-52 3-80",
    "M202 201c22-49 44-63 51-104S260 24 279 -6",
    "M348 208C372 181 416 179 438 154s-14-35-1-51 28-18 32-52L476-10",
    "M404 219c23-20 47-12 69-40s-1-49 11-81c9-25 22-55 39-85",
    "M478 215c25-18 31-26 49-25s37-13 39-34c5-40 13-54 38-69s40-38 49-87",
    "M555 199c-20-24-13-59 6-87s29-54 30-112",
    "M625 208c12-16 17-46 18-64 1-37 20-55 53-76s60-37 64-73",
    "M701 177c11-20 22-22 40-40s21-47 29-73 31-35 52-70",
    "M747 167c0-29 0-42 26-57s53-23 55-47 22-48 31-69",
    "M791 160c-6-29 24-43 48-46s43-25 74-61",
    "M657 135 707 154M676 107l65 27m-36-51 68 26m-42-50 51 28m3-42 53 30m-11-55 42 27",
    "M859 139c-7-15-8-31 6-37l64-25M870 124l59-11",
    "M-15 520C78 465 129 502 215 480s120-31 155-65M-10 545C64 492 175 545 261 492s94-27 153-53 57-26 111-27",
    "M18 566c44-24 92-50 151-30s108-15 141-33a397 397 0 0 1 133-43",
    "M49 465c8 15 6 29-7 46s-7 34 12 50m32-105c13 20 13 53-2 72m31-73c6 25 16 29 33 50s13 51 13 55",
    "M206 454c-21 22-21 44 0 58s30 29 26 48m35-112c-24 35-30 63 8 82s50 14 68 30",
    "M374 547c26-19 28-45 32-69s22-51 49-59 59 0 78-35",
    "M594 373v188m27-192v192m28-194v194m30-201v201m30-202v202m27-208v208m29-208v208m30-207v207m30-211v211m29-211v211m28-218v218m26-226v226",
    "M548 408 920 396M541 433l380-11M528 457l396-9m-413 33 414-7m-427 35 427-10m-433 38 433-12"
  ];
  const major = [
    "M-20 202C41 190 66 199 96 186s70-35 107-36 62 6 99-10 49-33 87-30",
    "M-10 148c43 0 68-28 105-31s68 6 97-5 49-27 88-24 67-31 75-53",
    "M-5 236c32 0 70-46 118-44 53 3 76-11 109-8s53 15 85 4 50-9 72 12 37 17 57 6",
    "M543 117c40-11 59-24 84-42 20-14 40-14 58-16 33-5 55-29 74-59",
    "M619 178c24-28 38-48 79-57s85-36 113-68 40-28 59-53",
    "M-20 489c55-13 106-36 150-27s77 18 131-11 82-20 121-27 54-24 88-11",
    "M87 560c14-59 51-81 117-82s85 10 129-10 36-31 60-43",
    "M309 560c38-40 93-31 139-51 25-11 59-81 108-99s103-1 142-13 51-9 89-13l133-8",
    "M482 560c1-29 34-30 51-54s35-63 65-77m143-78v208m-80-106 259-8"
  ];
  const highway = "M232 580c79-38 175-69 209-103 20-20 24-37 31-62l44-188c6-25 12-44 6-68-4-20-12-41-8-69 6-32 25-43 35-92";
  const interchange = "M514 235c5-21 15-29 29-34 14-6 19-15 16-27-5-17-2-33 18-42s41-13 68-22 51-16 72-40";
  const bunker = "M565 145c11 0 22 0 28 9 7 9 7 17 25 19l39 2 17-11";
  const secondary = "M471 416c-13 32-29 45-52 57-31 15-54 14-77 29-15 10-34 14-54 15";
  const selected = "M390 508c24-12 39-20 51-31 20-20 24-37 31-62l42-180c5-21 15-29 29-34 14-6 19-15 16-27-3-10-2-20 6-29 11 0 22 0 28 9 7 9 7 17 25 19l39 2";
  const alternate = "M514 235c6-25 14-52 8-76-4-20-12-41-8-69 1-8 7-15 19-20s27-5 41 3 26 12 39 11c40-5 64 21 48 57l-4 34";

  const themes = {
    day:{water:"#cfdbd9",land:"#e9e6d9",park:"#d9ded0",relief:"#c4ccbd",minor:"#f2f1e7",casing:"#d6d4c8",major:"#fbf9f0",highway:"#fcfbef",labels:"#5b655d",waterType:"#617777",route:"#2553e6",routeEdge:"#fbf9f0",alt:"#62758c",dest:"#122035",point:"#fff"},
    night:{water:"#17232e",land:"#263138",park:"#222e31",relief:"#303c3d",minor:"#364148",casing:"#202930",major:"#415057",highway:"#526066",labels:"#a5b0ae",waterType:"#899da4",route:"#9bbaff",routeEdge:"#17232d",alt:"#7d8b95",dest:"#dfe6f6",point:"#17232d"}
  };
  const line = (d, stroke, width, attrs="") => '<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" '+attrs+'/>';
  const shape = (d, fill) => '<path d="'+d+'" fill="'+fill+'"/>';
  const t = (x,y,value,c,add="") => '<text x="'+x+'" y="'+y+'" fill="'+c+'" '+add+'>'+value+'</text>';

  function render({night=false,mode="drive",route=0}={}) {
    const c=themes[night?"night":"day"];
    let map='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 920 560" width="920" height="560" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Schematic map of the Golden Gate and Fort Baker">';
    map+='<rect width="920" height="560" fill="'+c.water+'"/>';
    for(const d of [north,south]) map+=shape(d,c.land);
    for(const d of coastFeatures) map+=shape(d,c.park);
    for(const d of [
      "M1 136c88-35 118-18 193-36s101-38 154-48","M1 146c88-35 125-21 198-39s102-35 155-48","M1 152c94-35 124-18 200-35s98-34 157-52","M2 161c92-33 132-19 202-34s105-37 157-54",
      "M3 169c93-26 129-17 197-33s115-36 168-55","M7 177c96-27 130-14 204-32s113-40 162-54","M42 186c68-14 115-15 176-30s124-39 161-56",
      "M90 225c46-17 81-14 126-30s80-38 121-57","M103 231c46-17 81-15 128-33s73-39 110-56","M116 233c39-15 89-15 128-34s68-37 101-54",
      "M235 445c-31 29-90 29-155 40s-62 29-80 34","M256 452c-42 30-113 33-169 47s-71 25-90 31","M273 451c-38 38-118 41-173 55s-76 23-105 34","M298 456c-30 35-129 49-181 61s-92 25-122 36",
      "M447 128c21-6 43-11 58-25s22-34 21-48m-83 84c22-7 47-14 62-27s25-34 27-48m-84 83c19-7 43-12 62-27s25-35 28-48m-82 83c17-7 43-12 61-26s24-37 28-52"
    ]) map+=line(d,c.relief,1);
    for(const d of minor) map+=line(d,c.minor,1.75);
    for(const d of major) map+=line(d,c.major,3.1);
    for(const d of [secondary,interchange,bunker,alternate]) map+=line(d,c.casing,7.5);
    for(const d of [secondary,interchange,bunker,alternate]) map+=line(d,c.major,5.5);
    map+=line(highway,c.casing,12);
    map+=line(highway,c.highway,9);
    const parked=mode==="park", degraded=mode==="lost"||mode==="restore";
    if(parked) map+=line(alternate,c.alt,4.5,'stroke-dasharray="6 6"');
    const active=route===0?selected:"M390 508c24-12 39-20 51-31 20-20 24-37 31-62l42-180c6-25 14-52 8-76-4-20-12-41-8-69 1-8 7-15 19-20s27-5 41 3 26 12 39 11c40-5 64 21 48 57l-4 34";
    map+=line(active,c.routeEdge,12);
    map+=line(active,degraded?c.alt:c.route,8,degraded?'stroke-dasharray="10 9"':"");
    const ff='font-family="Helvetica Neue, Arial, sans-serif" font-size="14" font-weight="500"';
    const city='font-family="Helvetica Neue, Arial, sans-serif" font-size="16" font-weight="700" letter-spacing="2"';
    const water='font-family="Georgia, serif" font-size="22" font-style="italic" letter-spacing="1.6"';
    map+=t(157,126,"MARIN HEADLANDS",c.labels,city)+t(703,97,"SAUSALITO",c.labels,city)+t(624,484,"PRESIDIO",c.labels,city);
    map+=t(105,206,"Conzelman Rd",c.labels,ff)+t(613,109,"Alexander Ave",c.labels,ff)+t(711,396,"Marina Blvd",c.labels,ff);
    map+=t(601,304,"San Francisco Bay",c.waterType,water)+t(136,325,"Golden Gate",c.waterType,water);
    map+=t(538,342,"Golden Gate Bridge",c.labels,ff+' transform="rotate(-76 538 342)"');
    if(parked) map+=t(293,533,"Presidio",c.labels,ff);
    map+='<circle cx="657" cy="175" r="12" fill="'+c.dest+'" stroke="'+c.point+'" stroke-width="2.5"/><circle cx="657" cy="175" r="3.5" fill="'+c.point+'"/>';
    map+=t(674,198,"Fort Baker",c.dest,'font-family="Helvetica Neue, Arial, sans-serif" font-weight="700" font-size="18"');
    const px=parked?390:500,py=parked?508:296;
    if(degraded){
      map+='<circle cx="'+px+'" cy="'+py+'" r="43" fill="#e5af45" fill-opacity=".18" stroke="#b98935" stroke-dasharray="5 5" stroke-width="2"/><circle cx="'+px+'" cy="'+py+'" r="10" fill="#b98935" stroke="'+c.point+'" stroke-width="2"/>';
    }else if(parked){
      map+='<circle cx="'+px+'" cy="'+py+'" r="8" fill="'+c.route+'" stroke="'+c.point+'" stroke-width="2.5"/>';
    }else{
      map+='<circle cx="'+px+'" cy="'+py+'" r="21" fill="'+c.routeEdge+'" fill-opacity=".9"/><path d="M-12 11 0-15 12 11 0 6Z" transform="translate('+px+' '+py+') rotate(13)" fill="'+c.route+'"/>';
    }
    map+='<rect x="476" y="112" width="34" height="25" rx="6" fill="'+c.point+'" stroke="'+c.alt+'" stroke-width="1"/>'+t(493,130,"101",c.dest,'text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="700"');
    map+='</svg>';
    return map;
  }
  return {render};
})();
if(typeof module!=="undefined") module.exports=mapData;
