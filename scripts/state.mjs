const API="http://localhost:5000/api";
const r=await fetch(API+"/auth/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:process.argv[2],password:"password123"})});
const {token}=await r.json();
const p=await (await fetch(API+"/posts/"+process.argv[3],{headers:{Authorization:"Bearer "+token}})).json();
console.log(JSON.stringify({token, status:p.post.status, err:p.post.error, title:p.post.title, seo:p.post.seo?.score, claims:p.post.claimCounts, refs:p.post.references?.length, secs:p.post.sections?.length, log:(p.post.jobLog||[]).slice(-2)}));
