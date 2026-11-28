window.makeSolver = () => {
  const start = performance.now();
  const worker = new Worker(new URL('./solver.js', import.meta.url), {type:'module'});
  return new Promise((resolve, reject) => {
    let finishRun;
    worker.onerror = (event) => reject(Error(event.message ?? 'worker failed'));
    worker.onmessage = ({data}) => {
      if (data.ready) resolve({
        warmupMs: data.warmupMs, startupMs: performance.now()-start,
        init: data.init, isolation: data.isolation,
        run: (netlist) => new Promise(done => { finishRun=done; worker.postMessage(netlist); }),
        close: () => worker.terminate(),
      });
      else finishRun(data);
    };
  });
};
