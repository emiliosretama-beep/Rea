#!/usr/bin/env python3
"""Baja los efectos y canciones de Mixkit que usa guion.json.  python3 sonidos.py <carpeta>
   Licencias gratis de Mixkit (https://mixkit.co/license/): valen para videos de redes. No redistribuir los
   archivos sueltos, por eso no están en el repo. La música NO se puede usar dentro del videojuego."""
import sys, os, subprocess
D = sys.argv[1]; os.makedirs(D + '/musica', exist_ok=True)
EFECTOS = {
 'Air_woosh': 'https://assets.mixkit.co/active_storage/sfx/1489/1489-preview.mp3',
 'Big_cinematic_impact': 'https://assets.mixkit.co/active_storage/sfx/788/788-preview.mp3',
 'Bike_passing_by_a_gravel_road': 'https://assets.mixkit.co/active_storage/sfx/1608/1608-preview.mp3',
 'Blockbuster_trailer_bass_drum': 'https://assets.mixkit.co/active_storage/sfx/553/553-preview.mp3',
 'Body_impact_falling_into_the_sand': 'https://assets.mixkit.co/active_storage/sfx/2498/2498-preview.mp3',
 'Boot_stomp_on_mud_surface': 'https://assets.mixkit.co/active_storage/sfx/3058/3058-preview.mp3',
 'Car_door_slam': 'https://assets.mixkit.co/active_storage/sfx/1564/1564-preview.mp3',
 'Car_window_breaking': 'https://assets.mixkit.co/active_storage/sfx/1551/1551-preview.mp3',
 'Cinematic_trailer_riser': 'https://assets.mixkit.co/active_storage/sfx/790/790-preview.mp3',
 'Collapsing_structure': 'https://assets.mixkit.co/active_storage/sfx/2958/2958-preview.mp3',
 'Deep_air_woosh': 'https://assets.mixkit.co/active_storage/sfx/2604/2604-preview.mp3',
 'Dirt_debris_falling': 'https://assets.mixkit.co/active_storage/sfx/402/402-preview.mp3',
 'Dramatic_metal_explosion_impact': 'https://assets.mixkit.co/active_storage/sfx/1687/1687-preview.mp3',
 'Drum_deep_impact': 'https://assets.mixkit.co/active_storage/sfx/563/563-preview.mp3',
 'Epic_movie_impact': 'https://assets.mixkit.co/active_storage/sfx/2901/2901-preview.mp3',
 'Epic_movie_trailer_whoosh_impact': 'https://assets.mixkit.co/active_storage/sfx/2918/2918-preview.mp3',
 'Falling_into_mud_surface': 'https://assets.mixkit.co/active_storage/sfx/385/385-preview.mp3',
 'Fast_car_drive_by': 'https://assets.mixkit.co/active_storage/sfx/1538/1538-preview.mp3',
 'Footsteps_on_frozen_ground': 'https://assets.mixkit.co/active_storage/sfx/538/538-preview.mp3',
 'Gravel_stones_small_avalanche': 'https://assets.mixkit.co/active_storage/sfx/1273/1273-preview.mp3',
 'Heavy_fall_into_mud': 'https://assets.mixkit.co/active_storage/sfx/753/753-preview.mp3',
 'Huge_crowd_cheering_victory': 'https://assets.mixkit.co/active_storage/sfx/462/462-preview.mp3',
 'Metal_tank_gear_shift': 'https://assets.mixkit.co/active_storage/sfx/2757/2757-preview.mp3',
 'Meteor_whoosh': 'https://assets.mixkit.co/active_storage/sfx/3024/3024-preview.mp3',
 'Motocross_motorcycle_engine': 'https://assets.mixkit.co/active_storage/sfx/2727/2727-preview.mp3',
 'Movie_trailer_epic_impact': 'https://assets.mixkit.co/active_storage/sfx/2908/2908-preview.mp3',
 'Punch_through_air': 'https://assets.mixkit.co/active_storage/sfx/2141/2141-preview.mp3',
 'Race_countdown': 'https://assets.mixkit.co/active_storage/sfx/1953/1953-preview.mp3',
 'Racing_motorcycle_speeding_up': 'https://assets.mixkit.co/active_storage/sfx/2724/2724-preview.mp3',
 'Sports_bike_engine': 'https://assets.mixkit.co/active_storage/sfx/2728/2728-preview.mp3',
 'Stadium_joy_shouting_crowd': 'https://assets.mixkit.co/active_storage/sfx/3022/3022-preview.mp3',
 'Stones_and_rocks_falling': 'https://assets.mixkit.co/active_storage/sfx/400/400-preview.mp3',
 'Truck_crash_with_explosion': 'https://assets.mixkit.co/active_storage/sfx/1616/1616-preview.mp3',
 'Whistling_stadium_crowd': 'https://assets.mixkit.co/active_storage/sfx/436/436-preview.mp3',
 'Winter_wind_loop': 'https://assets.mixkit.co/active_storage/sfx/1175/1175-preview.mp3',
}
MUSICA = {
 'Need_for_speed': 'https://assets.mixkit.co/music/369/369.mp3',
 'Trap_Electro_Vibes': 'https://assets.mixkit.co/music/126/126.mp3',
 'Epical_Drums_05': 'https://assets.mixkit.co/music/680/680.mp3',
 'Infected_Mushroom_Vibes': 'https://assets.mixkit.co/music/136/136.mp3',
}
for sub, dic in (('', EFECTOS), ('musica/', MUSICA)):
    for n, u in dic.items():
        f = f'{D}/{sub}{n}.mp3'
        if not os.path.exists(f): subprocess.run(['curl', '-sfL', '--max-time', '60', '-A', 'Mozilla/5.0', '-o', f, u], check=True)
print(len(EFECTOS), 'efectos y', len(MUSICA), 'canciones en', D)
