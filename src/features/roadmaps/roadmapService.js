import { supabase } from '../../lib/supabaseClient.js';
import { createRoadmapService } from './roadmapApi.js';
export const roadmapService = createRoadmapService(supabase);
