/**
 * Images for cards that TCGdex has no working image for, by TCGdex set id.
 * "*" in the URL stands for the card number, written as "ours=theirs" where the two differ.
 *
 * Every entry was checked to load the right card. Don't add cards without checking:
 * these sites answer with a real picture of something else for cards they don't have.
 */
export const REPLACEMENT_IMAGES: Record<string, Record<string, string>> = {
  '2011bw': {
    'https://images.pokemontcg.io/mcd11/*.png':
      '1 2 3 4 5 6 7 8 9 10 11 12',
  },
  '2012bw': {
    'https://images.pokemontcg.io/mcd12/*.png':
      '1 2 3 4 5 6 7 8 9 10 11 12',
  },
  '2014xy': {
    'https://images.scrydex.com/pokemon/mcd14-*/small':
      '1 2 3 4 5 6 7 8 9 10 11 12',
  },
  '2015xy': {
    'https://images.scrydex.com/pokemon/mcd15-*/small':
      '1 2 3 4 5 6 7 8 9 10 11 12',
  },
  '2016xy': {
    'https://images.pokemontcg.io/mcd16/*.png':
      '1 2 3 4 5 6 7 8 9 10 11 12',
  },
  '2017sm': {
    'https://images.scrydex.com/pokemon/mcd17-*/small':
      '1 2 3 4 5 6 7 8 9 10 11 12',
  },
  '2018sm': {
    'https://images.scrydex.com/pokemon/mcd18-*/small':
      '1 2 3 4 5 6 7 8 9 10 11 12',
  },
  '2019sm': {
    'https://images.pokemontcg.io/mcd19/*.png':
      '1 2 3 4 5 6 7 8 9 10 11 12',
  },
  '2021swsh': {
    'https://images.pokemontcg.io/mcd21/*.png':
      '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25',
  },
  '2022swsh': {
    'https://images.pokemontcg.io/mcd22/*.png':
      '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15',
  },
  '2023sv': {
    'https://images.scrydex.com/pokemon/mcd23-*/small':
      '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15',
  },
  '2024sv': {
    'https://images.scrydex.com/pokemon/mcd24-*/small':
      '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15',
  },
  '30th': {
    'https://images.scrydex.com/pokemon/me55-*/small':
      'B G R',
  },
  '30th-c': {
    'https://images.scrydex.com/pokemon/me55c-*/small':
      '001=4 002=5 003=11 004=11g 005=18 006=19 007=25 008=33 009=41 010=43 011=47 012=50 013=57 014=58 015=69 016=85 017=89 018=94 019=99 020=100 021=101 022=106p 023=106m 024=106 025=108 026=114 027=123 028=138 029=149 030=203',
  },
  'bog': {
    'https://images.pokemontcg.io/bp/*.png':
      '1 2 3 4 5 6 7 8 9',
  },
  'bwp': {
    'https://images.pokemontcg.io/bwp/*.png':
      'BW04=BW004 BW05=BW005 BW96',
  },
  'cel25': {
    'https://images.pokemontcg.io/cel25/*.png':
      '25',
  },
  'cel25cc': {
    'https://images.pokemontcg.io/cel25c/*.png':
      'CC001=2_A CC002=4_A CC003=15_A CC004=73_A CC005=8_A CC006=15_B CC007=15_C CC008=24_A CC009=20_A CC010=66_A CC011=9_A CC012=86_A CC013=88_A CC014=93_A CC015=17_A CC016=15_D CC017=109_A CC018=145_A CC019=107_A CC020=113_A CC021=114_A CC022=54_A CC023=97_A CC024=76_A CC025=60_A',
  },
  'dc1': {
    'https://images.pokemontcg.io/dc1/*.png':
      '1',
  },
  'ecard2': {
    'https://images.pokemontcg.io/ecard2/*.png':
      '50b=50 50a=50 74a=74 74b=74 95a=95 95b=95 103b=103 103a=103 H01=H1 H02=H2 H03=H3 H04=H4 H05=H5 H06=H6 H07=H7 H08=H8 H09=H9 H10 H11 H12 H13 H14 H15 H16 H17 H18 H19 H20 H21 H22 H23 H24 H25 H26 H27 H28 H29 H30 H31 H32',
  },
  'ecard3': {
    'https://images.pokemontcg.io/ecard3/*.png':
      'H01=H1 H02=H2 H03=H3 H04=H4 H05=H5 H06=H6 H07=H7 H08=H8 H09=H9 H10 H11 H12 H13 H14 H15 H16 H17 H18 H19 H20 H21 H22 H23 H24 H25 H26 H27 H28 H29 H30 H31 H32',
  },
  'exu': {
    'https://images.pokemontcg.io/ex10/*.png':
      '! %3F=question A B C D E F G H I J K L M N O P Q R S T U V W X Y Z',
  },
  'hgssp': {
    'https://images.pokemontcg.io/hsp/*.png':
      'HGSS17 HGSS19 HGSS20 HGSS21 HGSS22 HGSS23 HGSS24 HGSS25',
  },
  'mee': {
    'https://images.scrydex.com/pokemon/mee-*/small':
      '001=1 002=2 003=3 004=4 005=5 006=6 007=7 008=8 009=9 010=10 011=11 012=12 013=13 014=14 015=15 016=16',
  },
  'mep': {
    'https://assets.tcgdex.net/en/me/mep/*/low.webp':
      '001 002 003 004 005 006 007 008 009 010 011 012 013 014 015 016 017 018 019 020 021 022 023 024 025 026 027 028 029 030 031 037 038 039 040 041 042 043 044 045',
    'https://images.scrydex.com/pokemon/mep-*/small':
      '032=32 033=33 034=34 035=35 036=36 046=46 047=47 048=48 049=49 050=50 051=51 052=52 053=53 054=54 055=55 056=56 057=57 058=58 059=59 060=60 061=61 062=62 063=63 064=64 065=65 066=66 067=67 068=68 069=69 070=70 071=71 072=72 073=73 074=74 075=75 076=76 077=77 078=78 079=79 080=80 081=81 082=82 083=83 084=84 085=85 086=86 087=87 088=88 089=89 090=90 091=91 092=92 093=93 094=94 095=95 096=96 097=97 098=98 099=99 100 101 102 103 104 105 106 107 108 109 110 111 112 113 114 115 116 117 120',
  },
  'pl2': {
    'https://images.pokemontcg.io/pl2/*.png':
      '84',
  },
  'pop6': {
    'https://images.pokemontcg.io/pop6/*.png':
      '13 17',
  },
  'sm10': {
    'https://images.pokemontcg.io/sm10/*.png':
      '195a',
  },
  'sm2': {
    'https://images.pokemontcg.io/sm2/*.png':
      '143',
  },
  'sm3.5': {
    'https://images.pokemontcg.io/sm35/*.png':
      '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 49 50 51 52 53 54 55 56 57 58 59 60 61 62 63 64 65 66 67 68 69 70 71 72 73 74 75 76 77 78',
  },
  'sm6': {
    'https://images.pokemontcg.io/sm6/*.png':
      '82 90 122 126 134 140',
  },
  'sm7.5': {
    'https://images.pokemontcg.io/sm75/*.png':
      '1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30 31 32 33 34 35 36 37 38 39 40 41 42 43 44 45 46 47 48 49 50 51 52 53 54 55 56 57 58 59 60 61 62 63 64 65 66 67 68 69 70 71 72 73 74 75 76 77 78',
  },
  'smp': {
    'https://images.pokemontcg.io/smp/*.png':
      'SM125 SM135 SM136 SM144 SM146 SM147 SM155 SM156 SM167 SM168 SM169 SM170 SM179 SM180 SM181 SM182 SM183 SM184 SM185 SM186 SM188 SM189 SM190 SM191 SM192 SM193 SM194 SM195 SM196 SM197 SM198 SM199 SM200 SM218 SM219 SM220 SM221 SM222 SM223 SM224 SM225 SM226 SM227 SM228 SM229 SM230 SM231 SM232 SM233 SM234 SM235 SM236 SM237 SM238 SM239 SM240 SM241 SM242 SM243 SM244 SM245 SM246 SM247 SM248 SM89 SM90 SM93',
  },
  'sve': {
    'https://images.pokemontcg.io/sve/*.png':
      '001=1 002=2 003=3 004=4 005=5 006=6 007=7 008=8 009=9 010=10 011=11 012=12 013=13 014=14 015=15 016=16',
    'https://images.scrydex.com/pokemon/sve-*/small':
      '017=17 018=18 019=19 020=20 021=21 022=22 023=23 024=24',
  },
  'svp': {
    'https://images.pokemontcg.io/svp/*.png':
      '085=85',
    'https://images.scrydex.com/pokemon/svp-*/small':
      '102 175 176 190 208 209 210 211 212 219 220 221 222 223',
    'https://assets.tcgdex.net/en/sv/svp/*/low.webp':
      '191 192 196 199 200 201 202 203 204 205 213 214 215 216 217 218 224 225 500',
  },
  'swsh10tg': {
    'https://assets.tcgdex.net/en/swsh/swsh10/*/low.webp':
      'TG01 TG02 TG03 TG04 TG05 TG06 TG07 TG08 TG09 TG10 TG11 TG12 TG13 TG14 TG15 TG16 TG17 TG18 TG19 TG20 TG21 TG22 TG23 TG24 TG25 TG26 TG27 TG28 TG29 TG30',
  },
  'swsh11tg': {
    'https://assets.tcgdex.net/en/swsh/swsh11/*/low.webp':
      'TG01 TG02 TG03 TG04 TG05 TG06 TG07 TG08 TG09 TG10 TG11 TG12 TG13 TG14 TG15 TG16 TG17 TG18 TG19 TG20 TG21 TG22 TG23 TG24 TG25 TG26 TG27 TG28 TG29 TG30',
  },
  'swsh12.5gg': {
    'https://assets.tcgdex.net/en/swsh/swsh12.5/*/low.webp':
      'GG01 GG02 GG03 GG04 GG05 GG06 GG07 GG08 GG09 GG10 GG11 GG12 GG13 GG14 GG15 GG16 GG17 GG18 GG19 GG20 GG21 GG22 GG23 GG24 GG25 GG26 GG27 GG28 GG29 GG30 GG31 GG32 GG33 GG34 GG35 GG36 GG37 GG38 GG39 GG40 GG41 GG42 GG43 GG44 GG45 GG46 GG47 GG48 GG49 GG50 GG51 GG52 GG53 GG54 GG55 GG56 GG57 GG58 GG59 GG60 GG61 GG62 GG63 GG64 GG65 GG66 GG67 GG68 GG69 GG70',
  },
  'swsh12tg': {
    'https://assets.tcgdex.net/en/swsh/swsh12/*/low.webp':
      'TG01 TG02 TG03 TG04 TG05 TG06 TG07 TG08 TG09 TG10 TG11 TG12 TG13 TG14 TG15 TG16 TG17 TG18 TG19 TG20 TG21 TG22 TG23 TG24 TG25 TG26 TG27 TG28 TG29 TG30',
  },
  'swsh4.5sv': {
    'https://assets.tcgdex.net/en/swsh/swsh4.5/*/low.webp':
      'SV001 SV002 SV003 SV004 SV005 SV006 SV007 SV008 SV009 SV010 SV011 SV012 SV013 SV014 SV015 SV016 SV017 SV018 SV019 SV020 SV021 SV022 SV023 SV024 SV025 SV026 SV027 SV028 SV029 SV030 SV031 SV032 SV033 SV034 SV035 SV036 SV037 SV038 SV039 SV040 SV041 SV042 SV043 SV044 SV045 SV046 SV047 SV048 SV049 SV050 SV051 SV052 SV053 SV054 SV055 SV056 SV057 SV058 SV059 SV060 SV061 SV062 SV063 SV064 SV065 SV066 SV067 SV068 SV069 SV070 SV071 SV072 SV073 SV074 SV075 SV076 SV077 SV078 SV079 SV080 SV081 SV082 SV083 SV084 SV085 SV086 SV087 SV088 SV089 SV090 SV091 SV092 SV093 SV094 SV095 SV096 SV097 SV098 SV099 SV100 SV101 SV102 SV103 SV104 SV105 SV106 SV107 SV108 SV109 SV110 SV111 SV112 SV113 SV114 SV115 SV116 SV117 SV118 SV119 SV120 SV121 SV122',
  },
  'swsh9tg': {
    'https://assets.tcgdex.net/en/swsh/swsh9/*/low.webp':
      'TG01 TG02 TG03 TG04 TG05 TG06 TG07 TG08 TG09 TG10 TG11 TG12 TG13 TG14 TG15 TG16 TG17 TG18 TG19 TG20 TG21 TG22 TG23 TG24 TG25 TG26 TG27 TG28 TG29 TG30',
  },
  'swshp': {
    'https://images.pokemontcg.io/swshp/*.png':
      'SWSH074 SWSH075 SWSH177 SWSH251 SWSH282 SWSH283 SWSH284 SWSH287 SWSH288 SWSH289 SWSH290 SWSH292 SWSH293 SWSH302 SWSH303 SWSH304 SWSH305 SWSH306 SWSH307',
    'https://images.scrydex.com/pokemon/swshp-*/small':
      'SWSH299 SWSH300 SWSH301',
  },
  'tk-ex-latia': {
    'https://images.pokemontcg.io/tk1a/*.png':
      '1 2 3 4 5 6 7 8 9 10',
  },
  'tk-ex-latio': {
    'https://images.pokemontcg.io/tk1b/*.png':
      '1 2 3 4 5 6 7 8 9 10',
  },
  'tk-ex-m': {
    'https://images.pokemontcg.io/tk2b/*.png':
      '1 2 3 4 5 6 7 8 9 10 11 12',
  },
  'tk-ex-p': {
    'https://images.pokemontcg.io/tk2a/*.png':
      '1 2 3 4 5 6 7 8 9 10 11 12',
  },
  'xy8': {
    'https://images.pokemontcg.io/xy8/*.png':
      '146a',
  },
  'xya': {
    'https://images.pokemontcg.io/xy4/*.png':
      '24a',
    'https://images.pokemontcg.io/g1/*.png':
      '28a',
    'https://images.pokemontcg.io/xy10/*.png':
      '54a',
    'https://images.pokemontcg.io/xy3/*.png':
      '55a',
    'https://images.pokemontcg.io/xy6/*.png':
      '92a',
    'https://images.pokemontcg.io/xy9/*.png':
      '107a',
  },
  'xyp': {
    'https://images.pokemontcg.io/xyp/*.png':
      'XY39 XY46 XY68',
  },
};
