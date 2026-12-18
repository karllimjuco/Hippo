// All joints are in the 180 × 214 local coordinate space, with feet at y=198.
export function mascot(pose='idle',words=0){
 const reading=pose==='reading'||pose==='idle'
 const foot=x=>`<g transform="translate(${x} 181)"><path fill="#71422f" d="M-20 0Q-19-19 4-18Q20-18 20 5Q21 17 10 17H-13Q-26 16-20 0Z"/><path fill="#cc9874" d="M-17 14q0-10 7-9q4 1 4 9M-4 14q1-11 7-10q5 0 5 10M10 14q0-9 4-8q4 0 4 8"/></g>`
 const eye=x=>`<g transform="translate(${x} 57)"><g class="blink"><ellipse rx="10.8" ry="12" fill="#351b13"/><circle cx="3" cy="-4" r="3.4" fill="#fff7de"/></g></g>`
 const ear=x=>`<g transform="translate(${x} 34)"><g class="ear"><circle r="14" fill="#814b34"/><circle r="8.5" fill="#c48664"/></g></g>`
 const specs=pose==='reading'?`<g class="specs" fill="none" stroke="#35241c" stroke-width="4"><circle cx="65" cy="57" r="21"/><circle cx="119" cy="57" r="21"/><path d="M86 56Q92 50 98 56M44 53L33 49M140 53L151 49"/></g>`:''
 const book=reading?`<g class="littleBook"><path d="M47 137L90 145L134 137L130 170Q109 168 90 178Q68 168 50 170Z" fill="#234e42"/><path fill="#fff1d3" d="M50 132Q72 130 90 142Q106 130 131 132L128 162Q104 161 90 171Q74 161 53 162Z"/><path stroke="#d4b38b" stroke-width="2" d="M90 143V171"/><path d="M46 138L89 149L134 138L130 169L90 179L49 169Z" fill="#37705b"/><path stroke="#1e5549" stroke-width="4" d="M90 149V178"/><path fill="#ffc965" d="M105 144L114 142V157L109 154L105 159Z"/><ellipse cx="48" cy="152" rx="12" ry="13" fill="#9a6146"/><ellipse cx="132" cy="152" rx="12" ry="13" fill="#9a6146"/></g>`:''
 return `<svg class="buddy ${pose}" viewBox="0 0 180 214" aria-hidden="true" style="--syllables:${Math.min(11,Math.max(3,words))}">
 <ellipse class="ground" cx="90" cy="198" rx="60" ry="7.5" fill="#945532" opacity=".16"/>
 <g class="jump">
 ${foot(64)}${foot(117)}
 <g class="breath">
 <path fill="#814d37" d="M39 152C39 112 62 92 90 92S142 118 142 152Q142 186 90 186T39 152"/>
 <ellipse cx="91" cy="150" rx="34" ry="30" fill="#c38a67"/>
 <g transform="translate(48 125)"><g class="paw left"><path fill="#94593f" d="M10 4C7-11-6-8-14-1Q-29 13-27 32C-26 47-5 47-4 33Z"/><path fill="#b87a58" d="M-23 33q6 6 13 1q-4 8-11 4Z"/></g></g>
 <g transform="translate(132 125) scale(-1 1)"><g class="paw right"><path fill="#94593f" d="M10 4C7-11-6-8-14-1Q-29 13-27 32C-26 47-5 47-4 33Z"/><path fill="#b87a58" d="M-23 33q6 6 13 1q-4 8-11 4Z"/></g></g>
 <g class="head">
 ${ear(39)}${ear(143)}
 <path fill="#824b34" d="M25 85Q20 62 38 47C41 20 71 13 88 35L96 35C113 13 143 21 146 47Q164 62 158 85Q155 124 91 125T25 85"/>
 ${eye(65)}${eye(119)}
 <path fill="#aa7053" d="M19 95C19 70 53 60 75 69Q91 66 108 69C136 60 164 73 164 95C164 122 136 132 92 132S19 120 19 95"/>
 <path fill="#4c2518" d="M45 85C40 78 56 71 64 82S56 83 45 85M138 85C144 78 128 71 120 82S128 83 138 85"/>
 ${specs}
 <g class="mouth"><path fill="#492215" d="M73 101Q72 97 77 99Q92 105 107 99Q112 97 111 101C109 127 76 127 73 101"/><path fill="#dc8268" d="M81 116Q92 108 103 116Q92 125 81 116"/></g>
 </g>${book}</g></g></svg>`
}
