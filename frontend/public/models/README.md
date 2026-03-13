# Face API Models

To enable facial confidence analysis, download the face-api.js models:

1. Go to: https://github.com/justadudewhohacks/face-api.js/tree/master/weights

2. Download and place the following files in this directory:
   - tiny_face_detector_model-weights_manifest.json
   - tiny_face_detector_model-shard1
   - face_expression_model-weights_manifest.json
   - face_expression_model-shard1

The application will work without these models but will use simulated confidence scores instead.
