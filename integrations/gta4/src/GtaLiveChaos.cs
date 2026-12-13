using System;
using System.IO;
using System.Collections.Generic;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Drawing;
using GTA;
using GTA.Native;

// All game calls stay on ScriptHook's script thread. No GPS files or memory patches.
public sealed class GtaLiveChaos : Script {
 public static bool IsActive;
 public sealed class Command { public long seq; public string kind; public string name; public int cents; public string platform; public string giftName; public int quantity,hitsDone; public bool test,chaosVehicle; }
 public sealed class Envelope { public Command[] commands; }
 sealed class AttackCar { public Vehicle car; public Ped driver; public int expires=int.MaxValue; public bool hit,contact,chaos,turnRecovery; public int retaskAt,confirmAt,progressAt,recoveryUntil,recoveries; public Vector3 progressPosition,lastTarget; public Command gift; public float labelX,labelY,roofHeight; public bool labelVisible; }
 sealed class RocketShot { public GTA.Object projectile; public Vector3 direction; public int expires,armedAt; }
 sealed class Brawler { public Ped ped; public Command gift; public int hits,lastHitAt,sampleAt,retaskAt,doneAt,attackUntil,nextAttack; public bool fighting; public Vector3 left,right; public float labelX,labelY; public bool labelVisible; }
 readonly string folder=Environment.GetEnvironmentVariable("METAVERSE_GTA_STATE")??Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LiveStreamMetaverse","gta4");
 readonly JavaScriptSerializer json=new JavaScriptSerializer();
 readonly Queue<Command> waiting=new Queue<Command>();
 readonly Queue<Command> rocketReserve=new Queue<Command>();
 readonly Queue<Command> fallQueue=new Queue<Command>(); Command startingFall; int drunkStableSince;
 readonly List<Brawler> brawlers=new List<Brawler>();
 readonly List<AttackCar> cars=new List<AttackCar>();
 readonly List<RocketShot> rocketShots=new List<RocketShot>();
 readonly GTA.Font hudFont=new GTA.Font("Arial",.017f,FontScaling.ScreenUnits,true,false);
 readonly GTA.Font legendFont=new GTA.Font("Arial",.031f,FontScaling.ScreenUnits,true,false);
 readonly GTA.Font legendSmallFont=new GTA.Font("Arial",.018f,FontScaling.ScreenUnits,true,false);
 readonly GTA.Font legendBodyFont=new GTA.Font("Arial",.021f,FontScaling.ScreenUnits,true,false);
 readonly string[] legendTitles={"1–4 POINTS","5–9 POINTS","10–99 POINTS","100–499 POINTS","500+ POINTS"};
 readonly string[] legendDetails={"Fait tomber le joueur.","Fait apparaître quelqu’un\nqui cogne le joueur 3 fois.","Fait apparaître une auto\nqui fonce sur le joueur.","Fait tirer 5 roquettes\nau joueur.","Déclenche 2 min de chaos :\npolice, autos et roquettes."};
 readonly List<Command> recent=new List<Command>();
 readonly Dictionary<string,int> totals=new Dictionary<string,int>();
 long hudSerial; string announcement=""; int announcementUntil;
 Camera distantCamera,parkedCamera; float cameraYaw,cameraPitch; int cameraAt;
 bool active; long cursor; int pollAt,statusAt,drunkAt,busyUntil,rocketsLeft,nextRocket,rocketEnd,wantedUntil;
 Weapon previousWeapon; int previousRocketAmmo,previousWanted,rocketTimeout,chaosUntil,rocketInterval=1000; bool restoringRocket; GTA.Object launcherProp;
 bool hasRoute; Vector3 routeTarget; float routeStartDistance,routeDistance,routePercent; int routeAt,fallUntil;
 bool footGps;
 bool wasUpright=true;
 int knockAt,knockDuration;
 int groundSince,drunkResumeAt;
 Vector3 knockPush; Weather previousWeather; int previousHealth=100,weatherAt,bulletAt;
 string last="Prêt · téléphone ouvert + L (secours F10)";
 public GtaLiveChaos(){
  Directory.CreateDirectory(folder);json.MaxJsonLength=4000000;Interval=30;
  try{long.TryParse(File.ReadAllText(Path.Combine(folder,"cursor.txt")),out cursor);}catch{}
  try{Envelope saved=json.Deserialize<Envelope>(File.ReadAllText(Path.Combine(folder,"pending-rockets.json")));if(saved!=null&&saved.commands!=null)foreach(Command c in saved.commands)if(c.kind=="rockets"||c.kind=="chaos")rocketReserve.Enqueue(c);}catch{}
  try{Envelope saved=json.Deserialize<Envelope>(File.ReadAllText(Path.Combine(folder,"pending-fall.json")));if(saved!=null&&saved.commands!=null)foreach(Command c in saved.commands)if(c.kind=="fall")fallQueue.Enqueue(c);}catch{}
  BindPhoneNumber("5485550100",new PhoneDialDelegate(Toggle));
  Tick+=Update;KeyDown+=Key;PerFrameDrawing+=Draw;
  Log("Loaded; phone + L / F10; cursor="+cursor);WriteStatus();
 }
 void Log(string text){try{File.AppendAllText(Path.Combine(folder,"mod.log"),DateTime.UtcNow.ToString("s")+" "+text+Environment.NewLine);}catch{}}
 void Atomic(string file,string text){string path=Path.Combine(folder,file),temp=path+".mod-tmp";File.WriteAllText(temp,text);if(File.Exists(path))File.Replace(temp,path,null);else File.Move(temp,path);}
 void WriteStatus(){try{float enemyDistance=-1;foreach(Brawler b in brawlers)if(b.ped!=null&&b.ped.Exists()){float d=Horizontal(b.ped.Position,Player.Character.Position);if(enemyDistance<0||d<enemyDistance)enemyDistance=d;}Atomic("status.json",json.Serialize(new { active=active,heartbeat=(long)(DateTime.UtcNow-new DateTime(1970,1,1)).TotalMilliseconds,cursor=cursor,message=last,waiting=waiting.Count,rockets=rocketsLeft,wantedRemainingMs=Math.Max(0,wantedUntil-Game.GameTime),chaosRemainingMs=Math.Max(0,chaosUntil-Game.GameTime),pendingFalls=fallQueue.Count,drunkReady=ReadyForFall(Game.GameTime),activeCars=cars.Count,activeBrawlers=brawlers.Count,enemyDistance=enemyDistance,health=active?Player.Character.Health:0,headHeight=active?HeadHeight(Player.Character):0,weather=active?World.Weather.ToString():"",projectiles=rocketShots.Count }));}catch(Exception ex){Log("Status: "+ex.Message);}}
 void Key(object sender,GTA.KeyEventArgs e){
  if(e.Control){
   if(e.Key==Keys.D0&&!Game.isMultiplayer){ToggleDistantCamera();return;}
   if(e.Key==Keys.D9&&!Game.isMultiplayer){World.CurrentDayTime=new TimeSpan(9,0,0);World.Weather=Weather.ExtraSunny;weatherAt=Game.GameTime+5000;last="Matin ensoleillé · 09:00 · Ctrl+9";Game.DisplayText(last,3000);Log(last);WriteStatus();return;}
   if(e.Key==Keys.D8&&!Game.isMultiplayer){wantedUntil=0;previousWanted=0;Player.WantedLevel=0;Function.Call("CLEAR_WANTED_LEVEL",Player);Function.Call("APPLY_WANTED_LEVEL_CHANGE_NOW",Player);last="Police remise à zéro · Ctrl+8";Game.DisplayText(last,3000);Log(last);WriteStatus();return;}
   int tier=e.Key==Keys.D1?1:e.Key==Keys.D2?2:e.Key==Keys.D3?3:e.Key==Keys.D4?4:e.Key==Keys.D5?5:0;
   if(tier>0){if(!active){Game.DisplayText("Active le mode avec F10 avant le test.",2500);return;}waiting.Enqueue(new Command{seq=0,test=true,kind=tier==1?"fall":tier==2?"brawler":tier==3?"car":tier==4?"rockets":"chaos",cents=tier==1?1:tier==2?5:tier==3?10:tier==4?100:500,name="Test Ctrl+"+tier,giftName="Palier "+tier,quantity=1});Game.DisplayText("TEST Ctrl+"+tier+" ajouté à la file",2500);return;}
  }
  if(e.Key==Keys.F10){Toggle();return;}
  if(e.Key==Keys.L){Pointer task=new Pointer(typeof(int));if(Function.Call<bool>("GET_MOBILE_PHONE_TASK_SUB_TASK",Player.Character,task))Toggle();}
 }
 void Toggle(){
  if(Game.isMultiplayer){Game.DisplayText("Metaverse : mode histoire seulement.",3000);return;}
  active=!active;IsActive=active;if(active){drunkStableSince=0;hasRoute=false;routeAt=0;previousWeather=World.Weather;previousHealth=Player.Character.Health;World.Weather=Weather.ExtraSunny;weatherAt=Game.GameTime+5000;Player.Character.Health=10000;}last=active?"LIVE ACTIF · saoul et invincible":"LIVE DÉSACTIVÉ";
  if(!active){CloseDistantCamera();startingFall=null;RestoreRocket();CleanupRocketShots(true);knockAt=0;fallUntil=0;chaosUntil=0;Ped p=Player.Character;if(p!=null&&p.Exists()){p.Invincible=false;p.MakeProofTo(false,false,false,false,false);p.CanBeDraggedOutOfVehicle=true;Function.Call("SET_PED_IS_DRUNK",p,false);Function.Call("SWITCH_PED_TO_ANIMATED",p,true);Function.Call("SET_PLAYER_INVINCIBLE",Player,false);}Player.CanControlRagdoll=false;Function.Call("SET_PLAYER_DISABLE_CROUCH",Player,false);Function.Call("SET_CHAR_ALLOWED_TO_DUCK",Player.Character,true);SetFootGps(false);if(wantedUntil>0){Player.WantedLevel=previousWanted;wantedUntil=0;}CleanupCars(true);UpdateBrawlers(true);}
  if(!active){Player.MaxHealth=Math.Max(100,previousHealth);Player.Character.MaxHealth=Math.Max(100,previousHealth);World.Weather=previousWeather;Function.Call("SET_CHAR_SUFFERS_CRITICAL_HITS",Player.Character,true);Player.Character.Health=Math.Max(100,previousHealth);}
  WriteStatus();Game.DisplayText(last,3000);Log(last);
 }
 void CloseDistantCamera(){if(distantCamera==null)return;try{distantCamera.Deactivate();parkedCamera=distantCamera;}finally{distantCamera=null;}Log("Normal gameplay camera restored");}
 void ToggleDistantCamera(){
  if(distantCamera!=null){CloseDistantCamera();Game.DisplayText("Caméra normale · Ctrl+0",2500);return;}
  Vector3 direction=Unit(Game.DefaultCamera.Direction);cameraYaw=(float)Math.Atan2(direction.Y,direction.X);cameraPitch=.22f;
  distantCamera=parkedCamera??new Camera();parkedCamera=null;distantCamera.FOV=60;cameraAt=0;UpdateDistantCamera(Game.GameTime);distantCamera.Activate();
  Game.DisplayText("Caméra éloignée · Ctrl+0 pour revenir",3000);Log("Distant follow camera enabled");
 }
 void UpdateDistantCamera(int now){
  if(distantCamera==null)return;Ped p=Player.Character;if(p==null||!p.Exists())return;
  float dt=cameraAt==0?1:Math.Min(.1f,Math.Max(.001f,(now-cameraAt)/1000f));bool first=cameraAt==0;cameraAt=now;
  Point movement=Game.Mouse.MovementPixel;cameraYaw-=movement.X*.0025f;cameraPitch=Math.Max(-.15f,Math.Min(.8f,cameraPitch+movement.Y*.002f));
  Vector3 target=p.Position+new Vector3(0,0,1.0f);float distance=11f;
  Vector3 offset=new Vector3(-(float)Math.Cos(cameraYaw)*(float)Math.Cos(cameraPitch)*distance,-(float)Math.Sin(cameraYaw)*(float)Math.Cos(cameraPitch)*distance,(float)Math.Sin(cameraPitch)*distance);
  Vector3 desired=target+offset;float blend=first?1:1-(float)Math.Exp(-10*dt);distantCamera.Position=distantCamera.Position+(desired-distantCamera.Position)*blend;distantCamera.LookAt(target);
 }
 void Poll(){
  try{string path=Path.Combine(folder,"commands.json");if(!File.Exists(path))return;Envelope list=json.Deserialize<Envelope>(File.ReadAllText(path));if(list==null||list.commands==null)return;
   long newest=cursor;foreach(Command c in list.commands){
    if(c.seq>hudSerial){hudSerial=c.seq;if(!c.test){recent.Insert(0,c);if(recent.Count>3)recent.RemoveAt(3);string key=Clean(c.name,22)+" ["+Clean(c.platform,8)+"]";if(!totals.ContainsKey(key))totals[key]=0;totals[key]+=c.cents;}}
    if(c.seq<=newest)continue;if(c.kind!="fall"&&c.kind!="brawler"&&c.kind!="car"&&c.kind!="rockets"&&c.kind!="wanted"&&c.kind!="chaos")continue;waiting.Enqueue(c);newest=c.seq;}
   // Cursor advances only after native execution, not while merely buffering.
  }catch(IOException){}catch(Exception ex){Log("Poll: "+ex.Message);}
 }
 void Update(object sender,EventArgs e){
  try{
   int now=Game.GameTime;
   if(now>=statusAt){statusAt=now+1000;WriteStatus();}
   UpdateDistantCamera(now);
   if(!active||Game.isMultiplayer)return;
   Ped p=Player.Character;if(p==null||!p.Exists()||!p.isAlive)return;
   // Bullet damage events must reach Euphoria. Maintain a large health reserve instead
   // of the invincible flag, which suppresses bullet reactions and limp knockdowns.
   p.Invincible=false;p.MakeProofTo(false,true,true,true,false);p.CanBeDraggedOutOfVehicle=false;
   Function.Call("SET_PLAYER_INVINCIBLE",Player,false);Function.Call("SET_CHAR_SUFFERS_CRITICAL_HITS",p,false);
   UpdateBulletImpact(p,now);Player.MaxHealth=10000;p.MaxHealth=10000;p.Health=10000;
   if(now>=weatherAt){weatherAt=now+5000;World.Weather=Weather.ExtraSunny;}
   Function.Call("SET_PLAYER_DISABLE_CROUCH",Player,true);Function.Call("SET_CHAR_ALLOWED_TO_DUCK",p,false);if(Function.Call<bool>("IS_CHAR_DUCKING",p))Function.Call("SET_CHAR_DUCKING",p,false);
   if(knockAt>0&&now>=knockAt){knockAt=0;p.PreventRagdoll=false;Function.Call("SWITCH_PED_TO_RAGDOLL",p,1000,knockDuration,0,1,1,0);p.ApplyForce(knockPush,new Vector3(1,0,0));Log("Limp knockdown applied");if(startingFall!=null){Command applied=startingFall;startingFall=null;fallQueue.Dequeue();SaveFallQueue();Log("Queued fall applied #"+applied.seq+"; remaining="+fallQueue.Count);}}
   UpdateRecovery(p,now);
   if(now>=drunkAt){drunkAt=now+500;Function.Call("SET_PED_IS_DRUNK",p,true);Game.DefaultCamera.DrunkEffectIntensity=0;Function.Call("SET_PED_MOTION_BLUR",p,false);Player.CanControlRagdoll=now>=fallUntil;
    // Type 2 is the game's controllable, upright Euphoria balance, not a limp fall.
    // Never restart it over a donation knockdown or the getting-up transition.
    if(!p.isInVehicle()&&!p.isRagdoll&&!p.isGettingUp&&now>=fallUntil&&now>=drunkResumeAt)p.ForceRagdoll(60000,true);
   }
   SetFootGps(!p.isInVehicle()&&!Function.Call<bool>("IS_PAUSE_MENU_ACTIVE"));
   if(now>=routeAt){routeAt=now+250;UpdateRoute(p);}
   // Break the arrest task before it can reach the busted transition; do not turn police off.
   if(Function.Call<bool>("IS_PLAYER_BEING_ARRESTED")){
    Function.Call("CLEAR_CHAR_TASKS_IMMEDIATELY",p);Function.Call("SET_PLAYER_CONTROL",Player,true);p.ForceRagdoll(1200,false);Log("Arrest interrupted");
   }
   if(wantedUntil>0){if(now<wantedUntil){Player.WantedLevel=6;Function.Call("APPLY_WANTED_LEVEL_CHANGE_NOW",Player);}else{wantedUntil=0;Player.WantedLevel=previousWanted;last="Poursuite forcée terminée";}}
   if(restoringRocket){
    Function.Call("DISABLE_PLAYER_FIRING",Player,true);
    if(rocketsLeft>0&&now>=nextRocket){LaunchRocket(p,now);rocketsLeft--;nextRocket=now+rocketInterval;}
    if(now>=rocketEnd&&rocketsLeft==0)RestoreRocket();
    else if(now>=rocketTimeout){Log("Rocket safety timeout; unshot="+rocketsLeft);RestoreRocket();last="Tirs interrompus par le jeu; consulte mod.log";}
   }
   CleanupRocketShots(false);
   if(chaosUntil>0&&now>=chaosUntil){chaosUntil=0;last="KO total termine";}
   CleanupCars(false);UpdateBrawlers(false);UpdateCarLabels();wasUpright=HeadHeight(p)>.45f&&now>=fallUntil&&!p.isGettingUp;
   bool balanced=p.isRagdoll&&!p.isGettingUp&&!p.isInVehicle()&&HeadHeight(p)>.45f&&now>=fallUntil&&now>=drunkResumeAt&&knockAt==0;
   if(!balanced)drunkStableSince=0;else if(drunkStableSince==0)drunkStableSince=now;
   if(fallQueue.Count>0&&startingFall==null&&ReadyForFall(now)){startingFall=fallQueue.Peek();KnockDown(p,1700);last=Clean(startingFall.name,24)+" · chute !";announcement=(startingFall.test?"TEST · ":"")+Clean(startingFall.name,24)+" · "+Money(startingFall.cents)+" · fait tomber le joueur";announcementUntil=now+6000;Log("Standing drunk confirmed; starting queued fall #"+startingFall.seq+"; queued="+fallQueue.Count);}
   if(now>=pollAt){pollAt=now+250;RefreshHudAndQueue();}
   if(!restoringRocket&&rocketReserve.Count>0){Command next=rocketReserve.Peek();Execute(next,p,now);rocketReserve.Dequeue();SaveRocketReserve();}
   if(waiting.Count==0)return;
   Command c=waiting.Peek();Execute(c,p,now);waiting.Dequeue();if(c.seq>cursor){cursor=c.seq;Atomic("cursor.txt",cursor.ToString());}WriteStatus();
  }catch(Exception ex){Log(ex.ToString());last="Erreur du mod : voir mod.log";busyUntil=Game.GameTime+2000;}
 }
 void Execute(Command c,Ped p,int now){
  if(c.chaosVehicle&&now>=chaosUntil)return;
  if((c.kind=="rockets"||c.kind=="chaos")&&restoringRocket){if(c.seq>0)foreach(Command old in rocketReserve)if(old.seq==c.seq)return;rocketReserve.Enqueue(c);SaveRocketReserve();last=Clean(c.name,24)+" · roquettes/KO en réserve";return;}
  if(c.kind=="chaos"&&p.isInVehicle())throw new InvalidOperationException("Chaos en attente : descends du véhicule");
  string name=(c.name??"Anonyme").Replace("~","");if(name.Length>32)name=name.Substring(0,32);
  if(c.kind=="fall"){bool duplicate=false;if(c.seq>0)foreach(Command queued in fallQueue)if(queued.seq==c.seq){duplicate=true;break;}if(!duplicate){fallQueue.Enqueue(c);SaveFallQueue();Log("Fall queued #"+c.seq+"; count="+fallQueue.Count);}last=name+" · chute en file · attend le retour debout et saoul";}
  if(c.kind=="brawler"){Vector3 spawn=p.GetOffsetPosition(new Vector3((brawlers.Count%3-1)*2.5f,6+brawlers.Count%4,0));Ped attacker=World.CreatePed(new Model("M_Y_GJAM_LO_01"),spawn);if(attacker==null||!attacker.Exists())throw new Exception("Chargement du personnage en attente");attacker.Invincible=true;Function.Call("SET_CHAR_SUFFERS_CRITICAL_HITS",attacker,false);attacker.MakeProofTo(true,true,true,true,true);attacker.BlockPermanentEvents=true;Function.Call("SET_CHAR_WANTED_BY_POLICE",attacker,false);Function.Call("SET_CHAR_NEVER_TARGETTED",attacker,true);Function.Call("SET_CHAR_KEEP_TASK",attacker,true);Function.Call("REMOVE_ALL_CHAR_WEAPONS",attacker);Function.Call("SET_CHAR_AS_ENEMY",attacker,true);attacker.ChangeRelationship(p.RelationshipGroup,Relationship.Hate);Function.Call("SET_CHAR_WILL_USE_COVER",attacker,false);Function.Call("SET_CHAR_WILL_USE_CARS_IN_COMBAT",attacker,false);Function.Call("SET_CHAR_WILL_COWER_INSTEAD_OF_FLEEING",attacker,false);Function.Call("SET_CHAR_MOVE_ANIM_SPEED_MULTIPLIER",attacker,1.35f);Function.Call("SET_CHAR_MAX_MOVE_BLEND_RATIO",attacker,3.0f);brawlers.Add(new Brawler{ped=attacker,gift=c,hits=c.hitsDone,sampleAt=now,left=attacker.GetBonePosition(Bone.LeftHand),right=attacker.GetBonePosition(Bone.RightHand),lastHitAt=now-3000});last=name+" · personnage : trois coups !";}
  if(c.kind=="car"){
   if(p.isInVehicle()){last="Voiture en attente : descends du véhicule";throw new InvalidOperationException(last);}
   Vector3 spawn=World.GetNextPositionOnStreet(p.GetOffsetPosition(new Vector3((cars.Count%3-1)*7,22+cars.Count*6,0)));
   Vehicle car=World.CreateVehicle(new Model("blista"),spawn);if(car==null||!car.Exists())throw new Exception("Chargement voiture impossible");
   Vector3 toward=p.Position-spawn;car.Heading=(float)(Math.Atan2(-toward.X,toward.Y)*180/Math.PI);Ped driver=car.CreatePedOnSeat(VehicleSeat.Driver);
   if(driver==null||!driver.Exists()){car.Delete();throw new Exception("Chargement conducteur impossible");}
   driver.BlockPermanentEvents=true;Function.Call("SET_CHAR_WANTED_BY_POLICE",driver,false);Function.Call("SET_CHAR_NEVER_TARGETTED",driver,true);Function.Call("SET_CHAR_KEEP_TASK",driver,true);driver.Invincible=true;driver.MakeProofTo(true,true,true,true,true);Function.Call("SET_CHAR_SUFFERS_CRITICAL_HITS",driver,false);car.MakeProofTo(true,false,false,false,false);Function.Call("SET_CHAR_STAY_IN_CAR_WHEN_JACKED",driver,true);car.Speed=8;
   Function.Call("TASK_CAR_MISSION_PED_TARGET",driver,car,p,6,25.0f,3,0,25);
   cars.Add(new AttackCar{car=car,driver=driver,retaskAt=now+5000,progressAt=now+2200,progressPosition=car.Position,lastTarget=p.Position,roofHeight=car.Model.GetDimensions().Z,gift=c,chaos=c.chaosVehicle,expires=c.chaosVehicle?chaosUntil:int.MaxValue});busyUntil=now+1000;last=name+" · chauffeur jusqu’à la chute !";
  }
  if(c.kind=="rockets"){
   previousWeapon=p.Weapons.CurrentType;previousRocketAmmo=p.Weapons.RocketLauncher.Ammo;
   p.BlockWeaponSwitching=true;Function.Call("SET_CHAR_CURRENT_WEAPON_VISIBLE",p,false);Function.Call("DISABLE_PLAYER_FIRING",Player,true);
   launcherProp=World.CreateObject(new Model("rpg"),p.Position);if(launcherProp==null||!launcherProp.Exists())throw new Exception("Chargement du bazooka en attente");launcherProp.Collision=false;launcherProp.AttachToPed(p,Bone.RightHand,new Vector3(0,0,0),new Vector3(0,0,0));
   restoringRocket=true;rocketInterval=1000;rocketsLeft=5;nextRocket=now;rocketEnd=now+5000;rocketTimeout=now+20000;busyUntil=rocketEnd;last=name+" · 5 roquettes !";
  }
  if(c.kind=="chaos"){
   Execute(new Command{kind="rockets",name=c.name,cents=c.cents,giftName=c.giftName,quantity=c.quantity,test=c.test},p,now);
   chaosUntil=now+120000;rocketEnd=chaosUntil;rocketTimeout=chaosUntil+10000;rocketInterval=15000;rocketsLeft=8;busyUntil=chaosUntil;if(wantedUntil<=now)previousWanted=Player.WantedLevel;wantedUntil=Math.Max(wantedUntil,chaosUntil);Player.WantedLevel=6;
   for(int i=0;i<5;i++)Execute(new Command{kind="car",name=c.name,cents=c.cents,giftName=c.giftName,quantity=c.quantity,test=c.test,chaosVehicle=true},p,now);
   busyUntil=chaosUntil;last=name+" · KO TOTAL pendant 2 minutes !";
  }
  if(c.kind=="wanted"){if(wantedUntil<=now)previousWanted=Player.WantedLevel;wantedUntil=Math.Max(now,wantedUntil)+300000;Player.WantedLevel=6;last=name+" · 6 étoiles pendant 5 minutes !";}
  announcement=(c.test?"TEST · ":"")+Clean(c.name,24)+" · "+Money(c.cents)+" · "+last.Substring(Math.Min(last.Length,name.Length+3));announcementUntil=now+6000;
  Log("Executed #"+c.seq+" "+c.kind+" "+c.cents+" cents");
 }
 void RefreshHudAndQueue(){if(waiting.Count==0){Poll();return;}try{Envelope list=json.Deserialize<Envelope>(File.ReadAllText(Path.Combine(folder,"commands.json")));if(list==null||list.commands==null)return;foreach(Command c in list.commands){if(c.seq<=hudSerial)continue;hudSerial=c.seq;if(c.test)continue;recent.Insert(0,c);if(recent.Count>3)recent.RemoveAt(3);string key=Clean(c.name,22)+" ["+Clean(c.platform,8)+"]";if(!totals.ContainsKey(key))totals[key]=0;totals[key]+=c.cents;}}catch(IOException){}}
 static string Clean(string value,int max){string s=(value??"").Replace("~","").Replace("\r"," ").Replace("\n"," ");return s.Length>max?s.Substring(0,max-1)+"…":s;}
 static string Money(int cents){return cents+" points";}
 void SaveRocketReserve(){Atomic("pending-rockets.json",json.Serialize(new Envelope{commands=rocketReserve.ToArray()}));}
 bool ReadyForFall(int now){return drunkStableSince>0&&now-drunkStableSince>=500&&now>=fallUntil&&now>=drunkResumeAt&&knockAt==0;}
 void SaveFallQueue(){Atomic("pending-fall.json",json.Serialize(new Envelope{commands=fallQueue.ToArray()}));}
 static float NearSegment(Vector3 a,Vector3 b,Vector3 point){Vector3 ab=b-a;float n=Dot(ab,ab),t=n>.00001f?Math.Max(0,Math.Min(1,Dot(point-a,ab)/n)):0;return (point-new Vector3(a.X+ab.X*t,a.Y+ab.Y*t,a.Z+ab.Z*t)).Length();}
 void UpdateBrawlers(bool all){
  int now=Game.GameTime;Ped player=Player.Character;Vector3 head=new Vector3(0,0,0),body=head;if(!all&&brawlers.Count>0){head=player.GetBonePosition(Bone.Head);body=player.GetBonePosition(Bone.Spine2);}
  for(int i=brawlers.Count-1;i>=0;i--){Brawler b=brawlers[i];bool exists=b.ped!=null&&b.ped.Exists();
   if(!all&&exists&&b.ped.isAlive&&b.hits<3){
    float distance=Horizontal(b.ped.Position,player.Position);
    bool ready=now>=fallUntil&&knockAt==0&&!player.isGettingUp&&HeadHeight(player)>.45f;
    if(now>=b.attackUntil){
     if(distance<1.5f&&ready&&now>=b.nextAttack){
      const string dict="MELEE_UNARMED_BASE";Function.Call("REQUEST_ANIMS",dict);
      if(Function.Call<bool>("HAVE_ANIMS_LOADED",dict)){
       Vector3 facing=player.Position-b.ped.Position;b.ped.Heading=(float)(Math.Atan2(-facing.X,facing.Y)*180/Math.PI);
       Function.Call("TASK_PLAY_ANIM_NON_INTERRUPTABLE",b.ped,b.hits%2==0?"Jab":"Cross_R",dict,8.0f,false,false,false,false,900);
       b.attackUntil=now+900;b.nextAttack=now+1800;b.retaskAt=b.attackUntil;b.fighting=true;
       if(b.gift.test)Log("Brawler contact swing; distance="+distance);
      }
     }else if(distance>1.2f&&(b.fighting||now>=b.retaskAt)){
      b.fighting=false;b.retaskAt=now+1200;Vector3 goal=player.Position;
      Function.Call("TASK_FOLLOW_NAV_MESH_TO_COORD",b.ped,goal.X,goal.Y,goal.Z,4,2200,.35f);
     }else if(now>=b.retaskAt){b.retaskAt=now+700;Function.Call("TASK_STAND_STILL",b.ped,700);}
    }
    Vector3 left=b.ped.GetBonePosition(Bone.LeftHand),right=b.ped.GetBonePosition(Bone.RightHand);float dt=Math.Max(.01f,(now-b.sampleAt)/1000f);
    Vector3 middle=new Vector3(player.Position.X,player.Position.Y,player.Position.Z+.15f);
    bool leftHit=(left-b.left).Length()/dt>1.2f&&Math.Min(NearSegment(b.left,left,head),Math.Min(NearSegment(b.left,left,body),Math.Min(NearSegment(b.left,left,middle),NearSegment(head,player.Position,left))))<.55f;
    bool rightHit=(right-b.right).Length()/dt>1.2f&&Math.Min(NearSegment(b.right,right,head),Math.Min(NearSegment(b.right,right,body),Math.Min(NearSegment(b.right,right,middle),NearSegment(head,player.Position,right))))<.55f;
    bool damage=Function.Call<bool>("HAS_CHAR_BEEN_DAMAGED_BY_CHAR",player,b.ped,false);
    bool swing=(leftHit||rightHit)&&(now<b.attackUntil||Function.Call<bool>("IS_CHAR_IN_MELEE_COMBAT",b.ped));
    bool canHit=now>=fallUntil&&knockAt==0&&!player.isGettingUp&&distance<2.0f;
    if(canHit&&now-b.lastHitAt>=1500&&(damage||(swing&&HeadHeight(player)>.45f))){b.hits++;b.gift.hitsDone=b.hits;b.lastHitAt=now;KnockDown(player,2600);Vector3 push=Unit(new Vector3(player.Position.X-b.ped.Position.X,player.Position.Y-b.ped.Position.Y,0));knockPush=new Vector3(push.X*4.0f,push.Y*4.0f,.25f);Log("Brawler hit "+b.hits+"/3 with knockdown: "+Clean(b.gift.name,24));if(b.hits==3)b.doneAt=now+700;}
    if(damage)Function.Call("CLEAR_CHAR_LAST_DAMAGE_ENTITY",player);
    b.left=left;b.right=right;b.sampleAt=now;continue;
   }
   if(!all&&exists&&b.hits>=3&&now<b.doneAt)continue;
   if(exists)b.ped.Delete();brawlers.RemoveAt(i);if(!all&&b.hits<3)waiting.Enqueue(b.gift);
  }
 }
 static string GiftLine(Command c){return (c.test?"TEST · ":"")+Clean(c.name??"Anonyme",20)+" · "+Math.Max(1,c.quantity)+"x "+Clean(c.giftName??"Don",20)+" · "+Money(c.cents);}
 void SetFootGps(bool enabled){if(footGps==enabled)return;Function.Call("SET_IGNORE_NO_GPS_FLAG",enabled);Function.Call("SET_GPS_TEST_IN_3D_FLAG",enabled);footGps=enabled;Log("On-foot GPS native flags="+enabled);}
 void KnockDown(Ped p,int duration){duration=Math.Min(duration,1700);drunkStableSince=0;Player.CanControlRagdoll=false;Function.Call("CREATE_NM_MESSAGE",true,0);Function.Call("SEND_NM_MESSAGE",p);Function.Call("SWITCH_PED_TO_ANIMATED",p,true);knockPush=p.GetOffsetPosition(new Vector3(0,-1.8f,.1f))-p.Position;fallUntil=Game.GameTime+duration;knockDuration=duration;knockAt=Game.GameTime+60;}
 void UpdateRecovery(Ped p,int now){
  if(p.isInVehicle()){groundSince=0;return;}
  bool down=p.isRagdoll&&HeadHeight(p)<.25f&&!p.isInAir;
  if(!down){groundSince=0;return;}
  if(groundSince==0)groundSince=now;
  if(now-groundSince<1500)return;
  // Stop limp Euphoria and leave a grace period for the native get-up transition.
  knockAt=0;fallUntil=now;groundSince=0;drunkResumeAt=now+1600;Player.CanControlRagdoll=false;
  Function.Call("CREATE_NM_MESSAGE",true,0);Function.Call("SEND_NM_MESSAGE",p);Function.Call("SWITCH_PED_TO_ANIMATED",p,true);
  Log("Recovery requested after 1.5 seconds on ground");
 }
 void UpdateBulletImpact(Ped p,int now){
  bool bullet=false;for(int weapon=7;weapon<=17;weapon++){if(weapon==8)continue;if(Function.Call<bool>("HAS_CHAR_BEEN_DAMAGED_BY_WEAPON",p,weapon)){bullet=true;break;}}
  if(!bullet)bullet=Function.Call<bool>("HAS_CHAR_BEEN_DAMAGED_BY_WEAPON",p,52);
  if(!bullet)return;
  Function.Call("CLEAR_CHAR_LAST_WEAPON_DAMAGE",p);
  if(now<bulletAt)return;bulletAt=now+160;
  Ped shooter=null;float closest=200;
  foreach(Ped candidate in World.GetAllPeds()){if(candidate==null||!candidate.Exists()||candidate==p)continue;float d=(candidate.Position-p.Position).Length();if(d<closest&&Function.Call<bool>("HAS_CHAR_BEEN_DAMAGED_BY_CHAR",p,candidate,false)){shooter=candidate;closest=d;}}
  // Attribute the hit before damage-entity flags are cleared by melee handling.
  if(shooter==null){Log("Bullet hit; native Euphoria reaction (source unavailable)");return;}
  Vector3 away=Unit(p.Position-shooter.Position);float force=Math.Max(.65f,Math.Min(1.8f,(10000-p.Health)*.035f));
  p.ApplyForce(new Vector3(away.X*force,away.Y*force,.05f));Log("Bullet impact shove; force="+force);
 }
 static float Dot(Vector3 a,Vector3 b){return a.X*b.X+a.Y*b.Y+a.Z*b.Z;}
 static Vector3 Unit(Vector3 v){float n=v.Length();return n>.0001f?new Vector3(v.X/n,v.Y/n,v.Z/n):new Vector3(0,1,0);}
 void UpdateCarLabels(){if(cars.Count+brawlers.Count==0)return;foreach(AttackCar a in cars){a.labelVisible=false;if(a.car==null||!a.car.Exists())continue;Vector3 pos=a.car.Position;pos.Z+=Math.Max(.8f,a.roofHeight*.6f)+.3f;a.labelVisible=ProjectLabel(pos,out a.labelX,out a.labelY);}foreach(Brawler b in brawlers){b.labelVisible=false;if(b.ped==null||!b.ped.Exists())continue;Vector3 pos=b.ped.GetBonePosition(Bone.Head);pos.Z+=.3f;b.labelVisible=ProjectLabel(pos,out b.labelX,out b.labelY);}}
 bool ProjectLabel(Vector3 pos,out float x,out float y){Camera camera=distantCamera??Game.DefaultCamera;Vector3 origin=camera.Position,forward=Unit(camera.Direction),right=Unit(new Vector3(forward.Y,-forward.X,0));Vector3 up=Unit(new Vector3(right.Y*forward.Z,-right.X*forward.Z,right.X*forward.Y-right.Y*forward.X));float fov=camera.FOV;if(fov<10||fov>130)fov=60;float tan=(float)Math.Tan(fov*Math.PI/360),aspect=Game.Resolution.Width/(float)Math.Max(1,Game.Resolution.Height);Vector3 delta=pos-origin;float depth=Dot(delta,forward);x=0;y=0;if(depth<.3f)return false;x=.5f+Dot(delta,right)/(2*depth*tan*aspect);y=.5f-Dot(delta,up)/(2*depth*tan);return x>.08f&&x<.92f&&y>.03f&&y<.94f;}
 static float Horizontal(Vector3 a,Vector3 b){float x=a.X-b.X,y=a.Y-b.Y;return (float)Math.Sqrt(x*x+y*y);}
 void UpdateRoute(Ped p){Blip waypoint=Game.GetWaypoint();if(waypoint==null||!waypoint.Exists()){hasRoute=false;return;}Vector3 target=waypoint.Position;routeDistance=Horizontal(p.Position,target);if(!hasRoute||Horizontal(target,routeTarget)>2){routeTarget=target;routeStartDistance=Math.Max(8,routeDistance);hasRoute=true;}routePercent=routeDistance<=8?100:Math.Max(0,Math.Min(100,100*(1-routeDistance/routeStartDistance)));}
 static string TimeLeft(int until){int seconds=Math.Max(0,(int)Math.Ceiling((until-Game.GameTime)/1000.0));return (seconds/60)+":"+(seconds%60).ToString("00");}
 void HudText(GraphicsEventArgs e,string text,float x,float y,Color color){e.Graphics.DrawText(text,.018f+(x-.018f)*.86f,.035f+(y-.035f)*.86f,color,hudFont);}
 void DrawGiftLegend(GraphicsEventArgs e){
  // Keep the whole banner inside a centered 9:16 crop of the 16:9 gameplay.
  const float x=.36f,y=.012f,width=.28f,height=.131f;
  int tier=(Game.GameTime/4000)%legendTitles.Length;
  Color accent=tier==4?Color.FromArgb(255,255,110,80):Color.Gold;
  e.Graphics.DrawRectangle(new RectangleF(x,y,width,height),Color.FromArgb(235,10,17,25));
  e.Graphics.DrawRectangle(new RectangleF(x,y,width,.003f),accent);
  e.Graphics.DrawText("DONS · 1 PIÈCE / ÉTOILE = 1 POINT",new RectangleF(x+.007f,y+.009f,width-.014f,.025f),TextAlignment.Center,accent,legendSmallFont);
  e.Graphics.DrawText(legendTitles[tier],new RectangleF(x+.007f,y+.032f,width-.014f,.037f),TextAlignment.Center,Color.White,legendFont);
  e.Graphics.DrawText(legendDetails[tier],new RectangleF(x+.007f,y+.071f,width-.014f,.053f),TextAlignment.Center,Color.White,legendBodyFont);
  for(int i=0;i<5;i++)e.Graphics.DrawRectangle(new RectangleF(x+i*width/5,y+height-.003f,width/5-.002f,.003f),i==tier?accent:Color.FromArgb(255,55,65,75));
 }
 void Draw(object sender,GraphicsEventArgs e){
  if(!active||Game.isMultiplayer)return;
  e.Graphics.Scaling=FontScaling.ScreenUnits;
  e.Graphics.DrawRectangle(new RectangleF(0.018f,0.035f,0.344f,0.422f),Color.FromArgb(180,12,18,27));
  HudText(e,"METAVERSE LIVE · DERNIERS DONS",0.03f,0.045f,Color.Gold);
  for(int i=0;i<recent.Count;i++)HudText(e,GiftLine(recent[i]),0.03f,0.08f+i*0.028f,Color.White);
  if(recent.Count==0)HudText(e,"En attente des premiers dons…",0.03f,0.08f,Color.White);
  HudText(e,"TOP 3 DONATEURS · POINTS",0.03f,0.175f,Color.Gold);
  List<KeyValuePair<string,int>> top=new List<KeyValuePair<string,int>>(totals);top.Sort(delegate(KeyValuePair<string,int> a,KeyValuePair<string,int> b){return b.Value.CompareTo(a.Value);});
  for(int i=0;i<Math.Min(3,top.Count);i++)HudText(e,(i+1)+". "+top[i].Key+" · "+Money(top[i].Value),0.03f,0.21f+i*0.028f,Color.White);
  HudText(e,hasRoute?"TRAJET : "+routePercent.ToString("0")+" % · "+routeDistance.ToString("0")+" m du repère":"TRAJET : place ton repère sur la carte",0.03f,0.305f,Color.LightGreen);
  HudText(e,"IVRESSE ACTIVE · "+waiting.Count+" don(s) en attente",0.03f,0.335f,Color.White);
  List<string> effects=new List<string>();if(fallQueue.Count>0)effects.Add(fallQueue.Count+" chute(s) en file · retour debout et saoul");if(fallUntil>Game.GameTime)effects.Add("Chute "+TimeLeft(fallUntil));if(cars.Count>0)effects.Add(cars.Count+" chauffeur(s) · jusqu’à la chute");if(brawlers.Count>0)effects.Add(brawlers.Count+" adversaire(s) · trois coups chacun");if(chaosUntil>Game.GameTime)effects.Add("KO TOTAL "+TimeLeft(chaosUntil));if(restoringRocket)effects.Add("Roquettes "+TimeLeft(rocketEnd)+" · "+rocketsLeft+" à tirer");if(wantedUntil>Game.GameTime)effects.Add("6 étoiles "+TimeLeft(wantedUntil));
  for(int i=0;i<effects.Count;i++)HudText(e,effects[i],0.03f,0.365f+i*0.028f,Color.Gold);
  if(effects.Count==0)HudText(e,"Aucun effet de don en cours",0.03f,0.365f,Color.White);
  DrawGiftLegend(e);
  if(Game.GameTime<announcementUntil){e.Graphics.DrawRectangle(new RectangleF(.31f,.16f,.67f,.06f),Color.FromArgb(210,22,10,10));e.Graphics.DrawText(Clean(announcement,100),.325f,.175f,Color.Gold);}
  foreach(AttackCar a in cars)if(a.labelVisible){e.Graphics.DrawRectangle(new RectangleF(a.labelX-.08f,a.labelY-.02f,.16f,.035f),Color.FromArgb(220,190,20,25));e.Graphics.DrawText(Clean(a.gift.name,22),new RectangleF(a.labelX-.075f,a.labelY-.019f,.15f,.03f),TextAlignment.Center,Color.White);e.Graphics.DrawText("▼",a.labelX-.005f,a.labelY+.012f,Color.Red);}
  foreach(Brawler b in brawlers)if(b.labelVisible){e.Graphics.DrawRectangle(new RectangleF(b.labelX-.08f,b.labelY-.02f,.16f,.035f),Color.FromArgb(220,110,65,10));e.Graphics.DrawText(Clean(b.gift.name,20)+" · "+b.hits+"/3",new RectangleF(b.labelX-.075f,b.labelY-.019f,.15f,.03f),TextAlignment.Center,Color.White);}
 }
 void LaunchRocket(Ped p,int now){if(launcherProp==null||!launcherProp.Exists())throw new Exception("Bazooka indisponible");Vector3 d=launcherProp.GetOffsetPosition(new Vector3(0,1,0))-launcherProp.Position;float length=d.Length();if(length<.1f)throw new Exception("Orientation du bazooka indisponible");d=new Vector3(d.X/length,d.Y/length,d.Z/length);Vector3 grip=launcherProp.Position,spawn=new Vector3(grip.X+d.X*.95f,grip.Y+d.Y*.95f,grip.Z+d.Z*.95f);GTA.Object rocket=World.CreateObject(new Model("cj_rpg_rocket"),spawn);if(rocket==null||!rocket.Exists())throw new Exception("Chargement de la roquette en attente");Function.Call("SET_OBJECT_DYNAMIC",rocket,true);rocket.Collision=true;Function.Call("SET_OBJECT_RECORDS_COLLISIONS",rocket,true);rocket.Rotation=new Vector3((float)(Math.Atan2(d.Z,Math.Sqrt(d.X*d.X+d.Y*d.Y))*180/Math.PI),0,(float)(Math.Atan2(-d.X,d.Y)*180/Math.PI));rocket.Velocity=new Vector3(d.X*40,d.Y*40,d.Z*40);rocketShots.Add(new RocketShot{projectile=rocket,direction=d,expires=now+6000,armedAt=now});Log("Rocket launched from barrel; direction="+d.X+","+d.Y+","+d.Z);}
 void CleanupRocketShots(bool all){for(int i=rocketShots.Count-1;i>=0;i--){RocketShot shot=rocketShots[i];bool exists=shot.projectile!=null&&shot.projectile.Exists();bool impact=false;Vector3 pos=new Vector3(0,0,0);if(exists){pos=shot.projectile.Position;if(!all){impact=Function.Call<bool>("HAS_OBJECT_COLLIDED_WITH_ANYTHING",shot.projectile);float ground=World.GetGroundZ(pos);if(Math.Abs(ground-pos.Z)<8&&pos.Z<=ground+.1f){impact=true;pos.Z=ground+.1f;}if(!impact&&Game.GameTime<shot.expires){shot.projectile.Velocity=new Vector3(shot.direction.X*40,shot.direction.Y*40,shot.direction.Z*40);continue;}}shot.projectile.Delete();}if(!all&&exists){World.AddExplosion(pos,ExplosionType.Rocket,1f,true,false,0f);Log("Rocket exploded");Ped p=Player.Character;if(p!=null&&p.Exists()&&(p.Position-pos).Length()<5&&Game.GameTime>=fallUntil)KnockDown(p,1500);}rocketShots.RemoveAt(i);}}
 void RestoreRocket(){if(!restoringRocket)return;if(launcherProp!=null&&launcherProp.Exists())launcherProp.Delete();launcherProp=null;Ped p=Player.Character;if(p!=null&&p.Exists()){Function.Call("DISABLE_PLAYER_FIRING",Player,false);Function.Call("SET_CHAR_CURRENT_WEAPON_VISIBLE",p,true);p.BlockWeaponSwitching=false;p.Weapons.RocketLauncher.Ammo=previousRocketAmmo;p.Weapons[previousWeapon].Select();}restoringRocket=false;rocketsLeft=0;}
 static float HeadHeight(Ped p){return p.GetBonePosition(Bone.Head).Z-p.Position.Z;}
 void UpdateDriver(AttackCar a,Ped p,int now){
  if(a.hit||now<a.recoveryUntil)return;
  if(a.turnRecovery){a.turnRecovery=false;a.recoveryUntil=now+800;a.retaskAt=a.recoveryUntil;a.progressAt=a.recoveryUntil+2200;Function.Call("TASK_CAR_TEMP_ACTION",a.driver,a.car,a.recoveries%2==0?7:8,800);Log("Driver recovery: turn and retry");return;}
  Vector3 pos=a.car.Position,to=p.Position-pos,forward=Unit(a.car.GetOffsetPosition(new Vector3(0,1,0))-pos);
  float distance=Horizontal(pos,p.Position),ahead=Dot(Unit(new Vector3(to.X,to.Y,0)),forward);
  bool stuck=false;
  if(now>=a.progressAt){stuck=Horizontal(pos,a.progressPosition)<1.1f&&Math.Abs(a.car.Speed)<1.4f; a.progressAt=now+2200;a.progressPosition=pos;}
  if(stuck){
   a.recoveries++;a.turnRecovery=a.recoveries>=2;a.recoveryUntil=now+1500;a.retaskAt=a.recoveryUntil;a.progressAt=a.recoveryUntil+2200;
   Function.Call("TASK_CAR_TEMP_ACTION",a.driver,a.car,3,1500);
   Log("Driver recovery: reverse from obstacle; "+Clean(a.gift.name,24));return;
  }
  // A nearby target behind the car is reachable in reverse; do not attempt a full U-turn.
  if(distance<14&&ahead<-.35f&&now>=a.retaskAt){
   Vector3 beyond=p.Position+Unit(new Vector3(to.X,to.Y,0))*4.0f;
   Function.Call("TASK_CAR_DRIVE_TO_COORD",a.driver,a.car,beyond.X,beyond.Y,beyond.Z,9.0f,2,0,3,.5f,-1);
   a.recoveryUntil=now+1200;a.retaskAt=a.recoveryUntil;Log("Driver reverse attack: "+Clean(a.gift.name,24));return;
  }
  if(now>=a.retaskAt||Horizontal(p.Position,a.lastTarget)>6){
   // Flag 6 rams at full throttle; flag 4 overtakes and stops. Style 3 does not avoid the victim.
   Function.Call("TASK_CAR_MISSION_PED_TARGET",a.driver,a.car,p,6,25.0f,3,0,25);
   a.lastTarget=p.Position;a.retaskAt=now+5000;
  }
 }
 void CleanupCars(bool all){
  int now=Game.GameTime;Ped p=Player.Character;List<Command> retry=new List<Command>();
  for(int i=cars.Count-1;i>=0;i--){
   AttackCar a=cars[i];bool exists=a.car!=null&&a.car.Exists(),driverExists=a.driver!=null&&a.driver.Exists()&&a.driver.isAlive;
   if(!all&&exists&&driverExists&&now<a.expires){
    UpdateDriver(a,p,now);
    // Completion requires THIS vehicle's collision followed by an actual low body pose.
    // A fall from drunkenness, a rocket, or a different donation never completes this car.
    if(a.contact&&!a.hit&&now>=a.confirmAt){
     if(knockAt==0&&p.isRagdoll&&now<fallUntil&&HeadHeight(p)<.45f){a.hit=true;if(!a.chaos)a.expires=now+4000;Log("Driver impact confirmed then player down: "+Clean(a.gift.name,24));}
     else if(now>=fallUntil)a.contact=false;
    }
    bool eligible=!a.hit&&!a.contact&&wasUpright&&now>=fallUntil&&!p.isInVehicle()&&Math.Abs(a.car.Speed)>.8f;
    if(eligible&&Function.Call<bool>("IS_CHAR_TOUCHING_VEHICLE",p,a.car)){
     a.contact=true;a.confirmAt=now+400;KnockDown(p,3500);busyUntil=Math.Max(busyUntil,now+4000);Log("Actual donation car impact: "+Clean(a.gift.name,24));
    }
    continue;
   }
   if(a.driver!=null&&a.driver.Exists())a.driver.Delete();if(exists&&!p.isInVehicle(a.car))a.car.Delete();cars.RemoveAt(i);
   if(!all&&((a.chaos&&now<chaosUntil)||(!a.chaos&&!a.hit)))retry.Add(a.gift);
  }
  foreach(Command gift in retry)waiting.Enqueue(gift);
 }
}










