// Inclusive RGB frame intervals for the orange SF2 fighter (P2), also after a side switch.
// Labels describe visible poses, not reconstructed electrical inputs. Unlisted frames are unresolved.
// The damage comparison follows the middle (1.0×) lane.
const npcPoses = {
  // An optional fourth field identifies a button inferred from the move's animation.
  // These are active pose windows, not the duration of a physical button press.
  'marie-rose': [
    [0,5,'Stance'],[6,7,'Step'],[8,13,'Crouching jab','X'],[14,23,'Crouch'],
    [24,28,'Standing jab','X'],[29,38,'Stance'],[39,41,'Raised guard'],[42,51,'Recoil'],
    [52,54,'Crouch'],[55,58,'Sonic Boom'],[59,66,'Crouch'],[67,73,'Walk'],
    [74,82,'Stance'],[83,86,'Step'],[87,87,'Obscured'],[88,89,'Recoil']
  ],
  'robocop': [
    [0,12,'Aim'],[13,14,'Step'],[15,24,'Recoil'],[25,32,'Walk'],[33,82,'Aim'],
    [83,88,'Arm extended'],[89,89,'Aim']
  ],
  'naruto': [[0,38,'Stance'],[39,48,'Walk'],[49,84,'Stance'],[85,88,'Walk'],[89,89,'Standing punch']],
  'iori-yagami': [
    [0,35,'Stance'],[36,36,'Step'],[37,56,'Walk'],[57,70,'Stance'],[71,71,'Crouch'],
    [72,77,'Double sweep','C'],[78,87,'Sweep recovery'],[88,89,'Double sweep','C']
  ],
  'kratos': [
    [0,11,'Stance'],[12,13,'Crouch'],[14,19,'Walk'],[20,22,'Crouch'],[23,23,'Crouching kick','B'],
    [24,25,'Crouch recovery'],[26,28,'Crouch'],[29,30,'Crouching kick','B'],[31,32,'Crouch recovery'],
    [33,33,'Crouch'],[34,36,'Walk'],[37,63,'Stance'],[64,68,'Obscured'],
    [69,75,'Double sweep','C'],[76,84,'Sweep recovery'],[85,86,'Double sweep','C'],[87,89,'Sweep recovery']
  ],
  'saitama': [
    [0,2,'Stance'],[3,12,'Walk'],[13,20,'Crouch'],[21,22,'Takeoff'],[23,32,'Flash Kick'],
    [33,43,'Landing'],[44,46,'Crouch'],[47,53,'High kick'],[54,59,'Step'],
    [60,74,'Stance'],[75,86,'Walk'],[87,87,'Crouch'],[88,89,'Crouching kick']
  ],
  'white-fox': [
    [0,13,'Stance'],[14,22,'Recoil'],[23,34,'Stance'],[35,44,'Recoil'],[45,58,'Stance'],
    [59,62,'Crouch'],[63,66,'Sonic Boom'],[67,73,'Crouch'],[74,89,'Stance']
  ],
  'spider-man': [
    [0,18,'Stance'],[19,32,'Walk'],[33,36,'Sonic Boom'],[37,57,'Crouch'],[58,60,'Rising'],
    [61,61,'Crouch'],[62,67,'Crouching kick','B'],[68,71,'Crouch recovery'],[72,75,'Stance'],[76,89,'Walk']
  ],
  'autumn-shrine': [[0,20,'Stance'],[28,32,'Recoil'],[34,39,'Punch'],[40,48,'Stance'],[58,61,'Recoil'],[63,65,'Takeoff'],[66,75,'Airborne'],[78,81,'Jump kick'],[84,85,'Crouch'],[86,89,'Stance']],
  'inkwash-mountains': [[0,6,'Crouch'],[10,15,'Crouching kick'],[16,19,'Kick'],[21,22,'Airborne'],[23,26,'Jump kick'],[27,36,'Airborne'],[37,39,'Crouch'],[40,67,'Walk'],[68,89,'Stance']],
  'neon-city-night': [[0,4,'Stance'],[9,13,'Crouching kick'],[14,20,'Crouch'],[26,29,'Kick'],[31,33,'Takeoff'],[34,46,'Airborne'],[47,49,'Crouch'],[50,63,'Walk'],[64,89,'Stance']],
  'scarlet-festival-street': [[0,1,'Stance'],[2,10,'Walk'],[12,13,'Stance'],[14,21,'Walk'],[22,23,'Stance'],[24,28,'Punch'],[29,37,'Stance'],[38,41,'Walk'],[42,47,'Punch'],[49,54,'Stance'],[59,64,'Punch'],[71,75,'Stance'],[76,76,'Crouch'],[77,79,'Takeoff'],[80,89,'Airborne']],
  'golden-desert-ruins': [[0,31,'Crouch'],[34,37,'Sonic Boom'],[38,46,'Crouch'],[48,49,'Takeoff'],[50,62,'Airborne'],[63,65,'Crouch'],[66,69,'Sonic Boom'],[70,89,'Crouch']],
  'rasenshuriken': [[0,11,'Crouch'],[12,15,'Stance'],[16,19,'Sonic Boom'],[20,26,'Crouch'],[28,29,'Kick'],[30,47,'Airborne'],[49,56,'Stance'],[77,89,'Stance']],
  'meteor': [[0,14,'Stance'],[19,21,'Walk'],[24,53,'Stance'],[69,89,'Obscured']],
  'flame-golem': [[0,22,'Stance'],[24,37,'Recoil'],[38,48,'Stance'],[49,59,'Crouch'],[62,67,'Obscured']],
  'ice-prison': [[0,50,'Stance'],[59,63,'Obscured'],[66,89,'Frozen']],
  'getsuga': [[0,11,'Stance'],[14,17,'Takeoff'],[18,30,'Airborne'],[33,57,'Stance'],[59,68,'Walk'],[74,77,'Obscured'],[79,84,'Knockdown'],[85,89,'Crouch']],
  'water-breathing': [[2,3,'Crouch'],[5,22,'Walk'],[29,33,'Recoil'],[38,60,'Stance'],[61,64,'Crouch'],[66,77,'Obscured'],[80,89,'Crouch']],
  'lightning-strike': [[0,4,'Airborne'],[6,7,'Crouch'],[9,15,'Walk'],[16,19,'Stance'],[21,23,'Punch'],[27,30,'Walk'],[32,37,'Crouch'],[76,79,'Sonic Boom'],[80,86,'Crouch']],
  'damage': [[0,14,'Stance'],[15,22,'Walk'],[23,24,'Stance'],[25,31,'Standing jab','X'],[32,40,'Stance'],[43,51,'Recoil'],[54,55,'Crouching kick','C'],[56,57,'Crouch'],[61,62,'Crouching kick','C'],[67,73,'Walk'],[74,77,'Sonic Boom'],[78,89,'Crouch']],
  'lifesteal': [[0,14,'Stance'],[15,22,'Walk'],[23,24,'Stance'],[25,31,'Standing jab','X'],[32,40,'Stance'],[43,51,'Recoil'],[54,55,'Crouching kick','C'],[56,57,'Crouch'],[61,62,'Crouching kick','C'],[67,73,'Walk'],[74,77,'Sonic Boom'],[78,89,'Crouch']],
  'immunity': [[0,5,'Stance'],[8,11,'Walk'],[13,17,'Stance'],[21,41,'Stance'],[50,70,'Stance'],[71,78,'Recoil'],[79,89,'Stance']]
};

// P1 pose annotations supplement the command stripes in the character corpus.
// The Marie Rose replay has logged P1 inputs, and Iori's annotations travel with his clip.
const characterP1Poses = {
  'naruto': [[1,9,'High kick'],[12,27,'Airborne'],[51,64,'Airborne'],[69,80,'Crouch']],
  'robocop': [[0,7,'Stance'],[8,10,'Crouch'],[13,23,'High kick'],[30,39,'Crouch'],[41,55,'Airborne'],[56,69,'Stance'],[70,71,'Punch'],[80,81,'Punch']],
  'white-fox': [[1,12,'Airborne'],[13,19,'Jump kick'],[20,31,'Stance'],[32,43,'High kick'],[44,48,'Stance'],[49,51,'Punch'],[59,61,'Punch'],[69,81,'Recoil']],
  'spider-man': [[11,21,'Airborne'],[22,23,'Jump kick'],[24,25,'Landing'],[41,51,'Airborne'],[52,53,'Jump kick'],[54,55,'Landing'],[56,59,'Stance'],[60,61,'Punch'],[63,72,'Recoil']],
  'kratos': [[52,65,'Airborne'],[71,76,'Recoil']],
  'saitama': [[12,23,'Airborne'],[24,48,'Recoil'],[49,55,'Knockdown'],[56,59,'Rising'],[60,74,'Stance'],[75,81,'Walk'],[82,88,'High kick']]
};
