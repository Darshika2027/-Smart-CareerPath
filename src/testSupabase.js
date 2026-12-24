import { supabase } from "./lib/supabase";

async function testConnection() {
  const { data, error } = await supabase
    .from("internships")
    .select("*")
    .limit(1);

  if (error) {
    console.log("Supabase Error:", error.message);
  } else {
    console.log("Supabase Connected Successfully!");
    console.log(data);
  }
}

testConnection();