# Dayasagar Group buyer inquiry demo

Open `index.html` in your browser for a no-install demo with rules-based extraction. Use fictional data. The form, CRM records, clock, and outgoing messages are simulated within the browser session.

## Interview walkthrough

1. Submit the ready-to-visit sample. Show the extracted villa preference and the priority Sales record.
2. Submit it again to show duplicate detection. Advance the clock to log one simulated follow-up.
3. Submit the pricing sample, simulate a buyer reply, and advance the clock to show that another message is skipped.
4. Submit the browsing and unrelated samples. Browsers go to Nurture with no automated message. Unrelated pitches stay available in the archive for review.

## Run with a real model

Run `powershell -ExecutionPolicy Bypass -File .\start-local-llm.ps1` after installing the [llama.cpp Windows runtime](https://github.com/ggml-org/llama.cpp/releases) and [Qwen2.5 model weights](https://huggingface.co/bartowski/Qwen2.5-0.5B-Instruct-GGUF). To use the launcher's default layout, place the extracted runtime in `local-model/runtime` and the Q4_K_M model file in `local-model`, alongside the app files. Keep the terminal running and open [the local demo](http://127.0.0.1:3100). The source and ZIP exclude the runtime and weights.

You can also use Node.js 22 with a model already installed in a running local Ollama instance. Set `DAYASAGAR_OLLAMA_MODEL` to the installed model name and run `node server.js`. Open [the local demo](http://127.0.0.1:3100).

The model extracts property and intent as structured fields. The app validates the fields and uses fixed routing rules. If the model fails or times out, the result labels the offline fallback. The model receives the inquiry text. The name and email fields stay in the browser.

With the model running, use `node rehearse-llm.js` in a second terminal to check four paraphrased inquiries through the real model endpoint and routing code. Run the offline workflow tests with `node --test`.
