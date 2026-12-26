const prev=console.log;console.log=(...args)=>{prev(JSON.stringify({atMs:Math.round(performance.now())}));prev(...args)};
