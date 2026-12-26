import cv2,numpy as np,os,sys
R=[]
for k in sys.argv[2:]:
    im=[cv2.resize(cv2.imread(f'{sys.argv[1]}/{k}_{i}.jpg'),(180,320)) if os.path.exists(f'{sys.argv[1]}/{k}_{i}.jpg') else np.zeros((320,180,3),np.uint8) for i in (0,2,4,5)]; r=np.hstack(im); cv2.putText(r,k,(5,25),0,.8,(0,0,255),2); R.append(r)
while len(R)%3: R.append(R[0]*0)
cv2.imwrite(sys.argv[1]+'/p.jpg',np.vstack([np.hstack(R[i:i+3]) for i in range(0,len(R),3)]))
