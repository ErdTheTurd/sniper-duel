// Hand-cut plates for the Viremont diorama.
// Picture space: x = 1200 + worldZ * 20, y = 530 - worldY * 20.
// Paper shows where the knife cleared the ink. Paths are placed by hand.

export const S = 20;
export const ORIGIN = 1200;
export const FEET = 530;

const INK = "#1a1612";
const PAPER = "#f3ead7";
const BLOOD = "#8c2f2a";

export function plateX(z) {
  return ORIGIN + z * S;
}

export function plateY(y) {
  return FEET - y * S;
}

export function skyPlate() {
  return `
    <g id="layer-sky" fill="${INK}">
      <path fill="${BLOOD}" d="M430 118 C468 86, 534 84, 572 122 C548 108, 500 104, 462 128 C444 122, 436 120, 430 118 Z"/>
      <path fill="${PAPER}" d="M458 112 C492 96, 540 102, 558 124 C520 112, 486 116, 462 130 C452 122, 454 116, 458 112 Z"/>
      <path d="M392 146 L438 138 L452 150 L404 156 Z"/>
      <path d="M548 96 L586 88 L592 104 L556 108 Z"/>
      <path fill="${INK}" d="M210 168 L268 142 L332 156 L360 188 L318 214 L246 220 L198 196 Z"/>
      <path fill="${PAPER}" d="M236 176 L286 162 L304 178 L250 190 Z"/>
      <path fill="${PAPER}" d="M278 188 L318 176 L326 198 L284 206 Z"/>
      <path fill="${PAPER}" d="M248 198 L290 192 L286 208 L244 210 Z"/>
      <path d="M620 150 L704 128 L768 146 L790 184 L742 210 L656 204 L604 176 Z"/>
      <path fill="${PAPER}" d="M652 156 L710 144 L728 166 L662 174 Z"/>
      <path fill="${PAPER}" d="M700 170 L752 158 L760 186 L708 192 Z"/>
      <path fill="${PAPER}" d="M668 184 L720 178 L714 198 L660 196 Z"/>
      <path d="M980 96 L1064 78 L1148 102 L1162 146 L1104 168 L1012 160 L964 128 Z"/>
      <path fill="${PAPER}" d="M1012 108 L1076 96 L1094 122 L1024 130 Z"/>
      <path fill="${PAPER}" d="M1060 124 L1120 114 L1128 142 L1066 148 Z"/>
      <path d="M1420 132 L1510 112 L1604 138 L1618 178 L1548 204 L1452 196 L1404 164 Z"/>
      <path fill="${PAPER}" d="M1460 146 L1524 134 L1536 158 L1468 166 Z"/>
      <path fill="${PAPER}" d="M1510 160 L1568 150 L1572 176 L1512 180 Z"/>
      <path d="M1760 188 L1824 174 L1888 196 L1872 228 L1800 236 L1752 214 Z"/>
      <path fill="${PAPER}" d="M1784 200 L1836 192 L1840 212 L1788 216 Z"/>
      <g class="bird" data-i="0">
        <path d="M300 210 L332 198 L348 214 L318 212 Z"/>
        <path d="M346 214 L378 196 L372 216 L348 220 Z"/>
      </g>
      <g class="bird" data-i="1">
        <path d="M860 168 L888 154 L902 170 L874 172 Z"/>
        <path d="M900 170 L934 152 L928 174 L902 176 Z"/>
      </g>
      <g class="bird" data-i="2">
        <path d="M1288 214 L1316 200 L1330 216 L1302 218 Z"/>
        <path d="M1328 216 L1362 198 L1356 220 L1330 222 Z"/>
      </g>
      <g class="bird" data-i="3">
        <path d="M1688 146 L1712 136 L1724 150 L1700 152 Z"/>
        <path d="M1722 150 L1750 134 L1744 154 L1724 156 Z"/>
      </g>
    </g>`;
}

export function hillPlate() {
  return `
    <g id="layer-hills" fill="${INK}">
      <path d="M20 448 C140 400, 220 418, 310 372 C390 402, 470 348, 560 366 C660 330, 760 368, 860 340 C980 382, 1100 328, 1220 360 C1340 330, 1460 378, 1580 344 C1700 390, 1820 350, 1960 392 L1980 470 L20 478 Z"/>
      <path fill="${PAPER}" d="M240 410 C280 392, 330 404, 360 390 C332 412, 286 408, 246 422 Z"/>
      <path fill="${PAPER}" d="M500 368 C560 348, 620 362, 670 346 C624 372, 560 366, 508 384 Z"/>
      <path fill="${PAPER}" d="M900 360 C980 338, 1060 356, 1120 340 C1056 368, 980 360, 908 378 Z"/>
      <path fill="${PAPER}" d="M1360 364 C1440 344, 1520 366, 1588 348 C1520 376, 1440 368, 1368 384 Z"/>
      <path d="M40 492 C220 452, 380 478, 540 444 C720 418, 900 470, 1100 436 C1320 412, 1540 468, 1760 440 C1860 458, 1940 448, 1980 470 L1980 512 L30 518 Z"/>
      <path fill="${PAPER}" d="M320 470 C400 452, 480 468, 540 454 C478 478, 400 472, 328 488 Z"/>
      <path fill="${PAPER}" d="M860 456 C960 438, 1060 458, 1140 442 C1056 468, 960 460, 868 476 Z"/>
      <path fill="${PAPER}" d="M1480 456 C1580 440, 1680 462, 1760 446 C1680 470, 1580 462, 1488 478 Z"/>
    </g>`;
}

export function farPlate() {
  return `
    <g id="layer-far" fill="${INK}">
      <path d="M60 546 C420 534, 880 552, 1200 538 C1560 548, 1800 530, 1980 542 L1988 572 C1600 584, 900 566, 48 580 Z"/>

      <path d="M470 532 C500 470, 528 488, 548 436 C578 470, 600 448, 630 492 C636 530, 500 540, 470 532 Z"/>
      <path fill="${PAPER}" d="M520 470 C536 458, 552 466, 564 454 C552 472, 534 468, 522 482 Z"/>
      <path fill="${PAPER}" d="M548 492 C566 482, 582 492, 590 480 C578 498, 560 492, 546 504 Z"/>
      <path d="M430 532 C452 496, 478 508, 496 532 Z"/>

      <path d="M730 532 L778 468 L860 488 L812 532 Z"/>
      <path d="M748 478 L792 430 L846 456 L812 488 Z"/>
      <path fill="${PAPER}" d="M768 458 C786 448, 804 456, 818 446 C802 462, 784 456, 766 468 Z"/>
      <path fill="${PAPER}" d="M776 470 C798 462, 816 470, 828 462 C812 478, 794 472, 774 482 Z"/>
      <path d="M786 500 L820 500 L816 524 L790 526 Z"/>
      <path fill="${PAPER}" d="M796 506 L810 506 L808 518 L798 518 Z"/>
      <path d="M836 532 L868 500 L892 532 Z"/>

      <path d="M980 532 L1036 430 L1148 452 L1104 532 Z"/>
      <path d="M1004 444 L1064 378 L1132 412 L1088 456 Z"/>
      <path fill="${PAPER}" d="M1024 412 C1046 400, 1070 410, 1092 400 C1072 418, 1048 412, 1022 426 Z"/>
      <path fill="${PAPER}" d="M1036 428 C1062 418, 1088 428, 1110 418 C1086 436, 1060 428, 1034 442 Z"/>
      <path fill="${PAPER}" d="M1048 446 C1076 438, 1104 448, 1124 440 C1098 456, 1072 448, 1046 460 Z"/>
      <path d="M1048 478 L1084 478 L1080 516 L1052 518 Z"/>
      <path fill="${PAPER}" d="M1060 488 L1072 488 L1070 506 L1062 506 Z"/>
      <path d="M1116 532 L1160 486 L1188 532 Z"/>
      <path d="M1008 400 L1036 368 L1060 404 Z"/>

      <path d="M1244 532 L1268 348 L1364 358 L1390 532 Z"/>
      <path d="M1272 360 L1302 292 L1346 300 L1360 366 L1324 372 L1266 366 Z"/>
      <path fill="${PAPER}" d="M1276 390 C1304 382, 1332 392, 1356 384 C1330 400, 1302 394, 1274 406 Z"/>
      <path fill="${PAPER}" d="M1274 424 C1308 416, 1340 428, 1362 418 C1334 434, 1304 426, 1272 440 Z"/>
      <path d="M1286 392 C1290 430, 1296 448, 1304 452 L1328 448 C1332 420, 1324 392, 1316 378 C1304 388, 1294 384, 1286 392 Z"/>
      <path d="M1304 400 L1310 446"/>
      <path d="M1296 468 L1328 466 L1324 508 L1300 510 Z"/>
      <path fill="${PAPER}" d="M1306 478 L1316 478 L1314 498 L1308 498 Z"/>
      <path d="M1352 332 L1374 300 L1388 338 L1362 346 Z"/>
      <path d="M1370 304 L1378 268 L1386 308 Z"/>
      <g class="smoke" data-i="0">
        <path d="M1388 286 C1404 274, 1420 280, 1430 268 C1422 286, 1406 282, 1390 294 Z"/>
        <path d="M1416 260 C1434 248, 1450 258, 1456 246 C1446 264, 1430 258, 1414 270 Z"/>
      </g>

      <path d="M1472 532 L1524 446 L1628 468 L1592 532 Z"/>
      <path d="M1496 458 L1556 392 L1616 430 L1572 468 Z"/>
      <path fill="${PAPER}" d="M1516 424 C1540 412, 1566 422, 1590 412 C1566 430, 1540 422, 1514 438 Z"/>
      <path fill="${PAPER}" d="M1528 444 C1556 434, 1584 446, 1606 436 C1580 454, 1552 444, 1526 458 Z"/>
      <path d="M1544 484 L1580 482 L1576 516 L1548 518 Z"/>
      <path fill="${PAPER}" d="M1554 492 L1568 492 L1566 508 L1556 508 Z"/>
      <path d="M1604 532 L1652 492 L1680 532 Z"/>
      <path d="M1636 500 L1668 532 L1612 532 Z"/>

      <path d="M1760 532 L1804 470 L1888 492 L1852 532 Z"/>
      <path d="M1780 484 L1828 438 L1876 466 L1836 492 Z"/>
      <path fill="${PAPER}" d="M1800 456 C1822 446, 1844 456, 1862 448 C1842 464, 1820 456, 1798 470 Z"/>
      <path d="M1820 500 L1852 498 L1848 520 L1824 522 Z"/>
      <path d="M188 532 C210 490, 236 504, 258 468 C286 502, 304 484, 328 532 Z"/>
      <path fill="${PAPER}" d="M230 492 C248 482, 266 492, 278 482 C264 500, 246 494, 228 506 Z"/>
    </g>`;
}

export function riverPlate() {
  return `
    <g id="layer-river" fill="${INK}">
      <path d="M80 608 C480 596, 900 618, 1200 604 C1560 620, 1800 598, 1960 612 L1980 760 C1500 776, 800 748, 60 772 Z"/>
      <g class="ripple" data-i="0"><path fill="${PAPER}" d="M240 646 C300 638, 360 648, 410 640 C368 652, 310 646, 246 658 Z"/></g>
      <g class="ripple" data-i="1"><path fill="${PAPER}" d="M520 634 C600 624, 690 638, 760 628 C690 644, 600 636, 524 648 Z"/></g>
      <g class="ripple" data-i="2"><path fill="${PAPER}" d="M880 662 C980 650, 1100 668, 1180 654 C1096 674, 980 664, 886 678 Z"/></g>
      <g class="ripple" data-i="3"><path fill="${PAPER}" d="M1280 640 C1360 630, 1450 646, 1520 634 C1450 652, 1360 642, 1286 656 Z"/></g>
      <g class="ripple" data-i="4"><path fill="${PAPER}" d="M1640 668 C1720 656, 1800 670, 1860 658 C1800 678, 1720 668, 1646 682 Z"/></g>
      <g class="ripple" data-i="5"><path fill="${PAPER}" d="M300 708 C390 696, 500 714, 560 700 C490 722, 380 712, 306 726 Z"/></g>
      <g class="ripple" data-i="6"><path fill="${PAPER}" d="M700 724 C840 708, 980 728, 1080 712 C970 736, 830 724, 708 742 Z"/></g>
      <g class="ripple" data-i="7"><path fill="${PAPER}" d="M1240 730 C1380 714, 1520 734, 1620 716 C1510 742, 1360 728, 1248 748 Z"/></g>
      <path d="M760 612 L1036 598 L1048 640 L772 652 Z"/>
      <path fill="${PAPER}" d="M800 618 C860 612, 920 620, 970 614 C920 626, 860 620, 804 630 Z"/>
      <path fill="${PAPER}" d="M990 616 C1020 612, 1040 618, 1044 614 C1036 622, 1010 618, 992 624 Z"/>
      <path d="M1324 606 L1590 592 L1604 634 L1336 646 Z"/>
      <path fill="${PAPER}" d="M1360 612 C1430 604, 1500 614, 1556 606 C1500 620, 1430 612, 1364 624 Z"/>
      <path d="M1044 656 L1092 628 L1128 668 L1072 678 Z"/>
      <path d="M1172 678 L1224 642 L1256 692 L1190 700 Z"/>
      <path fill="${BLOOD}" transform="translate(4,-3)" d="M1104 646 L1168 638 L1176 658 L1110 664 Z"/>
      <path d="M748 590 L764 548 L780 594 Z"/>
      <path d="M1592 584 L1610 540 L1628 588 Z"/>
      <path d="M868 552 C874 590, 870 620, 866 640"/>
      <path d="M1504 546 C1510 588, 1506 622, 1502 642"/>
    </g>`;
}

export function nearPlate() {
  return `
    <g id="layer-near" fill="${INK}">
      <path d="M160 790 L420 772 L448 860 L148 878 Z"/>
      <path fill="${PAPER}" d="M200 804 L280 794 L292 818 L208 826 Z"/>
      <path fill="${PAPER}" d="M300 800 L380 790 L388 816 L308 822 Z"/>
      <path fill="${PAPER}" d="M230 830 L310 822 L318 844 L236 848 Z"/>
      <path d="M200 760 L248 730 L292 764 L246 778 Z"/>
      <path d="M300 754 L352 720 L392 758 L340 772 Z"/>
      <g class="grass" data-i="0"><path d="M188 792 L196 748 L206 794 Z"/></g>
      <g class="grass" data-i="1"><path d="M260 786 L272 736 L284 788 Z"/></g>
      <g class="grass" data-i="2"><path d="M340 780 L354 742 L366 784 Z"/></g>

      <path d="M560 804 L860 786 L888 882 L540 898 Z"/>
      <path fill="${PAPER}" d="M600 818 L700 808 L712 834 L608 842 Z"/>
      <path fill="${PAPER}" d="M730 812 L820 802 L828 828 L736 834 Z"/>
      <path fill="${PAPER}" d="M640 848 L760 838 L768 864 L646 870 Z"/>
      <path d="M620 778 L676 734 L724 782 L668 796 Z"/>
      <path d="M740 770 L804 728 L848 776 L786 790 Z"/>
      <g class="grass" data-i="3"><path d="M590 808 L604 756 L618 810 Z"/></g>
      <g class="grass" data-i="4"><path d="M700 800 L716 746 L730 804 Z"/></g>
      <g class="grass" data-i="5"><path d="M800 794 L818 750 L832 798 Z"/></g>

      <path d="M980 812 L1280 794 L1304 890 L960 906 Z"/>
      <path fill="${PAPER}" d="M1020 826 L1120 816 L1132 842 L1028 850 Z"/>
      <path fill="${PAPER}" d="M1160 820 L1248 810 L1256 836 L1166 842 Z"/>
      <path fill="${PAPER}" d="M1060 856 L1180 846 L1188 872 L1066 878 Z"/>
      <path d="M1040 786 L1100 740 L1148 790 L1092 804 Z"/>
      <path d="M1180 778 L1244 736 L1288 782 L1224 796 Z"/>
      <g class="grass" data-i="6"><path d="M1010 816 L1026 762 L1040 818 Z"/></g>
      <g class="grass" data-i="7"><path d="M1140 808 L1158 754 L1172 812 Z"/></g>

      <path d="M1420 800 L1688 784 L1712 876 L1400 890 Z"/>
      <path fill="${PAPER}" d="M1460 814 L1556 804 L1564 830 L1466 836 Z"/>
      <path fill="${PAPER}" d="M1588 808 L1668 798 L1674 824 L1594 830 Z"/>
      <path d="M1480 774 L1536 734 L1580 778 L1528 790 Z"/>
      <g class="grass" data-i="8"><path d="M1448 804 L1464 758 L1478 806 Z"/></g>
      <g class="grass" data-i="9"><path d="M1600 796 L1618 748 L1632 800 Z"/></g>

      <path d="M640 860 L724 844 L736 888 L648 896 Z"/>
      <path d="M700 868 L760 856 L768 892 L708 898 Z"/>
      <path d="M1080 872 L1168 856 L1180 904 L1088 910 Z"/>
      <path d="M1140 880 L1204 868 L1212 906 L1148 910 Z"/>
      <path d="M500 900 L560 888 L568 916 L508 920 Z"/>
      <path d="M1500 888 L1572 874 L1584 916 L1508 922 Z"/>
    </g>`;
}

export function forePlate() {
  return `
    <g id="layer-fore" fill="${INK}">
      <path d="M240 960 L340 930 L390 980 L300 1004 L220 988 Z"/>
      <path fill="${PAPER}" d="M270 956 L320 944 L332 968 L278 976 Z"/>
      <path d="M360 990 L430 968 L468 1012 L372 1024 Z"/>
      <path d="M700 940 L820 912 L870 972 L760 996 L688 970 Z"/>
      <path fill="${PAPER}" d="M740 948 L800 934 L812 958 L748 966 Z"/>
      <path d="M860 980 L940 962 L968 1008 L872 1016 Z"/>
      <path d="M1100 948 L1220 920 L1272 984 L1160 1008 L1088 978 Z"/>
      <path fill="${PAPER}" d="M1148 956 L1210 942 L1220 966 L1154 974 Z"/>
      <path d="M1280 990 L1360 972 L1392 1020 L1292 1028 Z"/>
      <path d="M1540 936 L1648 910 L1696 968 L1600 992 L1524 966 Z"/>
      <path fill="${PAPER}" d="M1580 948 L1640 934 L1650 956 L1588 964 Z"/>
      <path fill="${BLOOD}" transform="translate(-4,3)" d="M1188 968 L1236 960 L1244 984 L1194 992 Z"/>
      <path d="M1184 972 L1232 964 L1240 988 L1190 996 Z"/>
    </g>`;
}
