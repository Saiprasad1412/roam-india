import type {Kind} from '../../../../contracts/services'
/** Services landing is a chooser; category and explicit searches expose actual catalogue results. */
export function showServiceResults(kind:Kind|undefined,query:URLSearchParams){
 return Boolean(kind||query.get('destination')||query.get('q')||query.get('page'))
}
