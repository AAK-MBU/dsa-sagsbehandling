import { redirect } from "@sveltejs/kit";

import type { PageServerLoad } from "./$types";


/**
 * The siblings and the custody holders now share one tab, "Familie og
 * myndighed". The old address forwards there, so bookmarks and links in the
 * browser history still work.
 */
export const load: PageServerLoad = ({ params }) => {
  throw redirect(308, `/elev/${params.cpr}/familie-og-myndighed`);
};
