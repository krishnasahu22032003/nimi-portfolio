/* -------------------------------------------------------------------------
 * data/projectOrder.ts        (or src/data/projectOrder.ts)
 *
 * The CURATED order used by the "Next project" arrow at the end of every project.
 * It is completely independent of the carousel (order, position, or which project was opened first).
 *
 * Use the URL slugs (the keys of PROJECT_DETAILS in data/projects.ts):
 *   "one"   → Seesaw          /projects/one      (Project 1)
 *   "eight" → Puppet theatre  /projects/eight    (Project 8)
 *   "four"  → Echo Pan        /projects/four     (Project 4)
 *   "two"   → Chandigarh Chair /projects/two     (Project 2)
 *
 * To change the sequence later, just reorder this list. To add a project once it is published
 * (for example "three"), add its slug where it belongs.
 *
 * After the LAST project in the list, the Next arrow goes back to the FIRST one.
 * ---------------------------------------------------------------------- */
export const PROJECT_ORDER: readonly string[] = ["one", "eight", "four", "two"];