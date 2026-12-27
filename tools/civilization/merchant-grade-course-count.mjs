// Cardinality only. Existing mounted-owner, water, exact grade route and
// bidirectional physics checks are mandatory and remain at the caller.
export function merchantGradeCourseCountMatches(entrances,courses){
 return Array.isArray(entrances)&&[1,2].includes(entrances.length)&&
   entrances.every(e=>Array.isArray(e.at)&&e.at.length===3&&e.at.every(Number.isSafeInteger)&&['north','south','east','west'].includes(e.facing))&&
   new Set(entrances.map(e=>e.at.join())).size===entrances.length&&
   Array.isArray(courses)&&courses.length===entrances.length;
}
