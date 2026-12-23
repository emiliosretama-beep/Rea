# Saca la carrocería base (sin recortes) de un auto ya hecho: superficie densa, medio cuerpo, ejes x lado, y adelante, z arriba
import sys,numpy as np
K=sys.argv[1]; sys.argv=['x',K]; sys.path.insert(0,'.')
import motor,libreas as L
class Listo(Exception): pass
om=motor.Campo.malla
def malla(s,tris=0):
    S=om(s,60000); np.savez(f'base_{K}.npz',P=S.P.astype('f4'),N=S.N.astype('f4')); raise Listo
motor.Campo.malla=malla
try: L.arma(.012,0)
except Listo: print(K,'ok')
