import sys,subprocess,glob,numpy as np,sherpa_onnx
M=glob.glob('/home/user/artemnovitckii/claude-animation-skills/kit/models/sherpa-onnx-nemo-parakeet*/')[0]
r=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=M+'encoder.int8.onnx',decoder=M+'decoder.int8.onnx',joiner=M+'joiner.int8.onnx',tokens=M+'tokens.txt',model_type='nemo_transducer',num_threads=2)
a=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-ac','1','-ar','16000','-f','f32le','-'],capture_output=True).stdout,dtype=np.float32)
s=r.create_stream(); s.accept_waveform(16000,a); r.decode_stream(s); print(s.result.text)
