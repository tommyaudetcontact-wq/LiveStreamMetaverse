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
 sealed class AttackCar { public Vehicle car; public Ped driver; public int expires=int.MaxValue; public bool hit,contact,chaos; public int retaskAt,confirmAt; public Command gift; public float labelX,labelY; public bool labelVisible; }
 sealed class RocketShot { public GTA.Object projectile; public Vector3 direction; public int expires,armedAt; }
 sealed class Brawler { public Ped ped; public Command gift; public int hits,lastHitAt,sampleAt,retaskAt,doneAt; public Vector3 left,right; public float labelX,labelY; public bool labelVisible; }
 readonly string folder=Environment.GetEnvironmentVariable("METAVERSE_GTA_STATE")??Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LiveStreamMetaverse","gta4");
 readonly JavaScriptSerializer json=new JavaScriptSerializer();
 readonly Queue<Command> waiting=new Queue<Command>();
 readonly Queue<Command> rocketReserve=new Queue<Command>();
 readonly List<Brawler> brawlers=new List<Brawler>();
 readonly List<AttackCar> cars=new List<AttackCar>();
 readonly List<RocketShot> rocketShots=new List<RocketShot>();
 readonly List<Command> recent=new List<Command>();
 readonly Dictionary<string,int> totals=new Dictionary<string,int>();
 long hudSerial; string announcement=""; int announcementUntil;
 bool active; long cursor; int pollAt,statusAt,drunkAt,busyUntil,rocketsLeft,nextRocket,rocketEnd,wantedUntil;
 Weapon previousWeapon; int previousRocketAmmo,previousWanted,rocketTimeout,chaosUntil,rocketInterval=1000; bool restoringRocket; GTA.Object launcherProp;
 bool hasRoute; Vector3 routeTarget; float routeStartDistance,routeDistance,routePercent; int routeAt,fallUntil;
 bool footGps;
 bool wasUpright=true;
 int knockAt,knockDuration;
 string last="Prêt · téléphone ouvert + L (secours F10)";
 public GtaLiveChaos(){
  Directory.CreateDirectory(folder);json.MaxJsonLength=4000000;Interval=30;
  try{long.TryParse(File.ReadAllText(Path.Combine(folder,"cursor.txt")),out cursor);}catch{}
  try{Envelope saved=json.Deserialize<Envelope>(File.ReadAllText(Path.Combine(folder,"pending-rockets.json")));if(saved!=null&&saved.commands!=null)foreach(Command c in saved.commands)if(c.kind=="rockets"||c.kind=="chaos")rocketReserve.Enqueue(c);}catch{}
  BindPhoneNumber("5485550100",new PhoneDialDelegate(Toggle));
  Tick+=Update;KeyDown+=Key;PerFrameDrawing+=Draw;
  Log("Loaded; phone + L / F10; cursor="+cursor);WriteStatus();
 }
 void Log(string text){try{File.AppendAllText(Path.Combine(folder,"mod.log"),DateTime.UtcNow.ToString("s")+" "+text+Environment.NewLine);}catch{}}
 void Atomic(string file,string text){string path=Path.Combine(folder,file),temp=path+".mod-tmp";File.WriteAllText(temp,text);if(File.Exists(path))File.Replace(temp,path,null);else File.Move(temp,path);}
 void WriteStatus(){try{Atomic("status.json",json.Serialize(new { active=active,heartbeat=(long)(DateTime.UtcNow-new DateTime(1970,1,1)).TotalMilliseconds,cursor=cursor,message=last,waiting=waiting.Count,rockets=rocketsLeft,wantedRemainingMs=Math.Max(0,wantedUntil-Game.GameTime),chaosRemainingMs=Math.Max(0,chaosUntil-Game.GameTime),activeCars=cars.Count,projectiles=rocketShots.Count }));}catch(Exception ex){Log("Status: "+ex.Message);}}
 void Key(object sender,GTA.KeyEventArgs e){
  if(e.Control){
   int tier=e.Key==Keys.D1?1:e.Key==Keys.D2?2:e.Key==Keys.D3?3:e.Key==Keys.D4?4:e.Key==Keys.D5?5:0;
   if(tier>0){if(!active){Game.DisplayText("Active le mode avec F10 avant le test.",2500);return;}waiting.Enqueue(new Command{seq=0,test=true,kind=tier==1?"fall":tier==2?"brawler":tier==3?"car":tier==4?"rockets":"chaos",cents=tier==1?1:tier==2?5:tier==3?10:tier==4?100:500,name="Test Ctrl+"+tier,giftName="Palier "+tier,quantity=1});Game.DisplayText("TEST Ctrl+"+tier+" ajouté à la file",2500);return;}
  }
  if(e.Key==Keys.F10){Toggle();return;}
  if(e.Key==Keys.L){Pointer task=new Pointer(typeof(int));if(Function.Call<bool>("GET_MOBILE_PHONE_TASK_SUB_TASK",Player.Character,task))Toggle();}
 }
 void Toggle(){
  if(Game.isMultiplayer){Game.DisplayText("Metaverse : mode histoire seulement.",3000);return;}
  active=!active;IsActive=active;if(active){hasRoute=false;routeAt=0;}last=active?"LIVE ACTIF · saoul et invincible":"LIVE DÉSACTIVÉ";
  if(!active){RestoreRocket();CleanupRocketShots(true);knockAt=0;fallUntil=0;chaosUntil=0;Ped p=Player.Character;if(p!=null&&p.Exists()){p.Invincible=false;p.MakeProofTo(false,false,false,false,false);p.CanBeDraggedOutOfVehicle=true;Function.Call("SET_PED_IS_DRUNK",p,false);Function.Call("SWITCH_PED_TO_ANIMATED",p,true);Function.Call("SET_PLAYER_INVINCIBLE",Player,false);}Player.CanControlRagdoll=false;Function.Call("SET_PLAYER_DISABLE_CROUCH",Player,false);Function.Call("SET_CHAR_ALLOWED_TO_DUCK",Player.Character,true);SetFootGps(false);if(wantedUntil>0){Player.WantedLevel=previousWanted;wantedUntil=0;}CleanupCars(true);UpdateBrawlers(true);}
  WriteStatus();Game.DisplayText(last,3000);Log(last);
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
   if(!active||Game.isMultiplayer)return;
   Ped p=Player.Character;if(p==null||!p.Exists()||!p.isAlive)return;
   // Damage proofs stay on during knockdowns; the invincible flag itself can block limp ragdolls.
   p.Invincible=now>=fallUntil;p.MakeProofTo(true,true,true,true,true);p.CanBeDraggedOutOfVehicle=false;
   Function.Call("SET_PLAYER_INVINCIBLE",Player,now>=fallUntil);
   if(p.Health<500)p.Health=500;
   Function.Call("SET_PLAYER_DISABLE_CROUCH",Player,true);Function.Call("SET_CHAR_ALLOWED_TO_DUCK",p,false);if(Function.Call<bool>("IS_CHAR_DUCKING",p))Function.Call("SET_CHAR_DUCKING",p,false);
   if(knockAt>0&&now>=knockAt){knockAt=0;p.PreventRagdoll=false;Function.Call("SWITCH_PED_TO_RAGDOLL",p,1000,knockDuration,0,1,1,0);p.ApplyForceRelative(new Vector3(0,-1.8f,.1f),new Vector3(1,0,0));Log("Limp knockdown applied");}
   if(now>=drunkAt){drunkAt=now+500;Function.Call("SET_PED_IS_DRUNK",p,true);Game.DefaultCamera.DrunkEffectIntensity=0;Function.Call("SET_PED_MOTION_BLUR",p,false);Player.CanControlRagdoll=now>=fallUntil;
    // Type 2 is the game's controllable, upright Euphoria balance, not a limp fall.
    // Never restart it over a donation knockdown or the getting-up transition.
    if(!p.isInVehicle()&&!p.isRagdoll&&!p.isGettingUp&&now>=fallUntil)p.ForceRagdoll(60000,true);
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
  if(c.kind=="fall"){if(now<fallUntil||knockAt>0||p.isGettingUp){Log("Fall coalesced; no additional knockdown");last=name+" · chute déjà en cours";}else{KnockDown(p,3000);busyUntil=now+4500;last=name+" · chute !";}}
  if(c.kind=="brawler"){Vector3 spawn=p.GetOffsetPosition(new Vector3((brawlers.Count%3-1)*2.5f,6+brawlers.Count%4,0));Ped attacker=World.CreatePed(spawn);if(attacker==null||!attacker.Exists())throw new Exception("Chargement du personnage en attente");attacker.Invincible=true;attacker.MakeProofTo(true,true,true,true,true);attacker.BlockPermanentEvents=true;Function.Call("REMOVE_ALL_CHAR_WEAPONS",attacker);Function.Call("TASK_COMBAT",attacker,p);brawlers.Add(new Brawler{ped=attacker,gift=c,hits=c.hitsDone,sampleAt=now,left=attacker.GetBonePosition(Bone.LeftHand),right=attacker.GetBonePosition(Bone.RightHand),retaskAt=now+2000,lastHitAt=now-700});last=name+" · personnage : trois coups !";}
  if(c.kind=="car"){
   if(p.isInVehicle()){last="Voiture en attente : descends du véhicule";throw new InvalidOperationException(last);}
   Vector3 spawn=p.GetOffsetPosition(new Vector3((cars.Count%3-1)*5,19+cars.Count*3,0));
   Vehicle car=World.CreateVehicle(new Model("blista"),spawn);if(car==null||!car.Exists())throw new Exception("Chargement voiture impossible");
   car.Heading=p.Heading+180;Ped driver=car.CreatePedOnSeat(VehicleSeat.Driver);
   if(driver==null||!driver.Exists()){car.Delete();throw new Exception("Chargement conducteur impossible");}
   driver.BlockPermanentEvents=true;car.Speed=15;
   Function.Call("TASK_CAR_MISSION_PED_TARGET",driver,car,p,4,22.0f,2,2,1);
   cars.Add(new AttackCar{car=car,driver=driver,retaskAt=now+2000,gift=c,chaos=c.chaosVehicle,expires=c.chaosVehicle?chaosUntil:int.MaxValue});busyUntil=now+1000;last=name+" · chauffeur jusqu’à la chute !";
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
 static float NearSegment(Vector3 a,Vector3 b,Vector3 point){Vector3 ab=b-a;float n=Dot(ab,ab),t=n>.00001f?Math.Max(0,Math.Min(1,Dot(point-a,ab)/n)):0;return (point-new Vector3(a.X+ab.X*t,a.Y+ab.Y*t,a.Z+ab.Z*t)).Length();}
 void UpdateBrawlers(bool all){
  int now=Game.GameTime;Ped player=Player.Character;Vector3 head=new Vector3(0,0,0),body=head;if(!all&&brawlers.Count>0){head=player.GetBonePosition(Bone.Head);body=player.GetBonePosition(Bone.Spine2);}
  for(int i=brawlers.Count-1;i>=0;i--){Brawler b=brawlers[i];bool exists=b.ped!=null&&b.ped.Exists();
   if(!all&&exists&&b.ped.isAlive&&b.hits<3){
    if(now>=b.retaskAt){b.retaskAt=now+2000;Function.Call("TASK_COMBAT",b.ped,player);}
    Vector3 left=b.ped.GetBonePosition(Bone.LeftHand),right=b.ped.GetBonePosition(Bone.RightHand);float dt=Math.Max(.01f,(now-b.sampleAt)/1000f);
    bool leftHit=(left-b.left).Length()/dt>1.2f&&Math.Min(NearSegment(b.left,left,head),NearSegment(b.left,left,body))<.55f;
    bool rightHit=(right-b.right).Length()/dt>1.2f&&Math.Min(NearSegment(b.right,right,head),NearSegment(b.right,right,body))<.55f;
    bool damage=Function.Call<bool>("HAS_CHAR_BEEN_DAMAGED_BY_CHAR",player,b.ped,false);
    bool swing=(leftHit||rightHit)&&Function.Call<bool>("IS_CHAR_IN_MELEE_COMBAT",b.ped);
    if(now-b.lastHitAt>=650&&(damage||swing)){b.hits++;b.gift.hitsDone=b.hits;b.lastHitAt=now;Function.Call("CLEAR_CHAR_LAST_DAMAGE_ENTITY",player);Log("Brawler hit "+b.hits+"/3: "+Clean(b.gift.name,24));if(b.hits==3)b.doneAt=now+500;}
    b.left=left;b.right=right;b.sampleAt=now;continue;
   }
   if(!all&&exists&&b.hits>=3&&now<b.doneAt)continue;
   if(exists)b.ped.Delete();brawlers.RemoveAt(i);if(!all&&b.hits<3)waiting.Enqueue(b.gift);
  }
 }
 static string GiftLine(Command c){return (c.test?"TEST · ":"")+Clean(c.name??"Anonyme",20)+" · "+Math.Max(1,c.quantity)+"x "+Clean(c.giftName??"Don",20)+" · "+Money(c.cents);}
 void SetFootGps(bool enabled){if(footGps==enabled)return;Function.Call("SET_IGNORE_NO_GPS_FLAG",enabled);Function.Call("SET_GPS_TEST_IN_3D_FLAG",enabled);footGps=enabled;Log("On-foot GPS native flags="+enabled);}
 void KnockDown(Ped p,int duration){Player.CanControlRagdoll=false;Function.Call("CREATE_NM_MESSAGE",true,0);Function.Call("SEND_NM_MESSAGE",p);Function.Call("SWITCH_PED_TO_ANIMATED",p,true);fallUntil=Game.GameTime+duration;knockDuration=duration;knockAt=Game.GameTime+60;}
 static float Dot(Vector3 a,Vector3 b){return a.X*b.X+a.Y*b.Y+a.Z*b.Z;}
 static Vector3 Unit(Vector3 v){float n=v.Length();return n>.0001f?new Vector3(v.X/n,v.Y/n,v.Z/n):new Vector3(0,1,0);}
 void UpdateCarLabels(){if(cars.Count+brawlers.Count==0)return;foreach(AttackCar a in cars){a.labelVisible=false;if(a.car==null||!a.car.Exists())continue;Vector3 pos=a.car.Position;pos.Z+=2.8f;a.labelVisible=ProjectLabel(pos,out a.labelX,out a.labelY);}foreach(Brawler b in brawlers){b.labelVisible=false;if(b.ped==null||!b.ped.Exists())continue;Vector3 pos=b.ped.GetBonePosition(Bone.Head);pos.Z+=.45f;b.labelVisible=ProjectLabel(pos,out b.labelX,out b.labelY);}}
 bool ProjectLabel(Vector3 pos,out float x,out float y){Camera camera=Game.DefaultCamera;Vector3 origin=camera.Position,forward=Unit(camera.Direction),right=Unit(new Vector3(forward.Y,-forward.X,0));Vector3 up=Unit(new Vector3(right.Y*forward.Z,-right.X*forward.Z,right.X*forward.Y-right.Y*forward.X));float fov=camera.FOV;if(fov<10||fov>130)fov=60;float tan=(float)Math.Tan(fov*Math.PI/360),aspect=Game.Resolution.Width/(float)Math.Max(1,Game.Resolution.Height);Vector3 delta=pos-origin;float depth=Dot(delta,forward);x=0;y=0;if(depth<.3f)return false;x=.5f+Dot(delta,right)/(2*depth*tan);y=.5f-Dot(delta,up)*aspect/(2*depth*tan);return x>.08f&&x<.92f&&y>.03f&&y<.94f;}
 static float Horizontal(Vector3 a,Vector3 b){float x=a.X-b.X,y=a.Y-b.Y;return (float)Math.Sqrt(x*x+y*y);}
 void UpdateRoute(Ped p){Blip waypoint=Game.GetWaypoint();if(waypoint==null||!waypoint.Exists()){hasRoute=false;return;}Vector3 target=waypoint.Position;routeDistance=Horizontal(p.Position,target);if(!hasRoute||Horizontal(target,routeTarget)>2){routeTarget=target;routeStartDistance=Math.Max(8,routeDistance);hasRoute=true;}routePercent=routeDistance<=8?100:Math.Max(0,Math.Min(100,100*(1-routeDistance/routeStartDistance)));}
 static string TimeLeft(int until){int seconds=Math.Max(0,(int)Math.Ceiling((until-Game.GameTime)/1000.0));return (seconds/60)+":"+(seconds%60).ToString("00");}
 void Draw(object sender,GraphicsEventArgs e){
  if(!active||Game.isMultiplayer)return;
  e.Graphics.Scaling=FontScaling.ScreenUnits;
  e.Graphics.DrawRectangle(new RectangleF(0.018f,0.035f,0.40f,0.49f),Color.FromArgb(180,12,18,27));
  e.Graphics.DrawText("METAVERSE LIVE · DERNIERS DONS",0.03f,0.045f,Color.Gold);
  for(int i=0;i<recent.Count;i++)e.Graphics.DrawText(GiftLine(recent[i]),0.03f,0.08f+i*0.028f,Color.White);
  if(recent.Count==0)e.Graphics.DrawText("En attente des premiers dons…",0.03f,0.08f,Color.White);
  e.Graphics.DrawText("TOP 3 DONATEURS · POINTS",0.03f,0.175f,Color.Gold);
  List<KeyValuePair<string,int>> top=new List<KeyValuePair<string,int>>(totals);top.Sort(delegate(KeyValuePair<string,int> a,KeyValuePair<string,int> b){return b.Value.CompareTo(a.Value);});
  for(int i=0;i<Math.Min(3,top.Count);i++)e.Graphics.DrawText((i+1)+". "+top[i].Key+" · "+Money(top[i].Value),0.03f,0.21f+i*0.028f,Color.White);
  e.Graphics.DrawText(hasRoute?"TRAJET : "+routePercent.ToString("0")+" % · "+routeDistance.ToString("0")+" m du repère":"TRAJET : place ton repère sur la carte",0.03f,0.305f,Color.LightGreen);
  e.Graphics.DrawText("IVRESSE ACTIVE · "+waiting.Count+" don(s) en attente",0.03f,0.335f,Color.White);
  List<string> effects=new List<string>();if(fallUntil>Game.GameTime)effects.Add("Chute "+TimeLeft(fallUntil));if(cars.Count>0)effects.Add(cars.Count+" chauffeur(s) · jusqu’à la chute");if(brawlers.Count>0)effects.Add(brawlers.Count+" adversaire(s) · trois coups chacun");if(chaosUntil>Game.GameTime)effects.Add("KO TOTAL "+TimeLeft(chaosUntil));if(restoringRocket)effects.Add("Roquettes "+TimeLeft(rocketEnd)+" · "+rocketsLeft+" à tirer");if(wantedUntil>Game.GameTime)effects.Add("6 étoiles "+TimeLeft(wantedUntil));
  for(int i=0;i<effects.Count;i++)e.Graphics.DrawText(effects[i],0.03f,0.365f+i*0.028f,Color.Gold);
  if(effects.Count==0)e.Graphics.DrawText("Aucun effet de don en cours",0.03f,0.365f,Color.White);
  if(Game.GameTime<announcementUntil){e.Graphics.DrawRectangle(new RectangleF(.31f,.16f,.67f,.06f),Color.FromArgb(210,22,10,10));e.Graphics.DrawText(Clean(announcement,100),.325f,.175f,Color.Gold);}
  foreach(AttackCar a in cars)if(a.labelVisible){e.Graphics.DrawRectangle(new RectangleF(a.labelX-.08f,a.labelY-.02f,.16f,.035f),Color.FromArgb(220,190,20,25));e.Graphics.DrawText(Clean(a.gift.name,22),new RectangleF(a.labelX-.075f,a.labelY-.019f,.15f,.03f),TextAlignment.Center,Color.White);e.Graphics.DrawText("▼",a.labelX-.005f,a.labelY+.012f,Color.Red);}
  foreach(Brawler b in brawlers)if(b.labelVisible){e.Graphics.DrawRectangle(new RectangleF(b.labelX-.08f,b.labelY-.02f,.16f,.035f),Color.FromArgb(220,110,65,10));e.Graphics.DrawText(Clean(b.gift.name,20)+" · "+b.hits+"/3",new RectangleF(b.labelX-.075f,b.labelY-.019f,.15f,.03f),TextAlignment.Center,Color.White);}
 }
 void LaunchRocket(Ped p,int now){if(launcherProp==null||!launcherProp.Exists())throw new Exception("Bazooka indisponible");Vector3 d=launcherProp.GetOffsetPosition(new Vector3(0,1,0))-launcherProp.Position;float length=d.Length();if(length<.1f)throw new Exception("Orientation du bazooka indisponible");d=new Vector3(d.X/length,d.Y/length,d.Z/length);Vector3 grip=launcherProp.Position,spawn=new Vector3(grip.X+d.X*.95f,grip.Y+d.Y*.95f,grip.Z+d.Z*.95f);GTA.Object rocket=World.CreateObject(new Model("cj_rpg_rocket"),spawn);if(rocket==null||!rocket.Exists())throw new Exception("Chargement de la roquette en attente");Function.Call("SET_OBJECT_DYNAMIC",rocket,true);rocket.Collision=true;Function.Call("SET_OBJECT_RECORDS_COLLISIONS",rocket,true);rocket.Rotation=new Vector3((float)(Math.Atan2(d.Z,Math.Sqrt(d.X*d.X+d.Y*d.Y))*180/Math.PI),0,(float)(Math.Atan2(-d.X,d.Y)*180/Math.PI));rocket.Velocity=new Vector3(d.X*40,d.Y*40,d.Z*40);rocketShots.Add(new RocketShot{projectile=rocket,direction=d,expires=now+6000,armedAt=now});Log("Rocket launched from barrel; direction="+d.X+","+d.Y+","+d.Z);}
 void CleanupRocketShots(bool all){for(int i=rocketShots.Count-1;i>=0;i--){RocketShot shot=rocketShots[i];bool exists=shot.projectile!=null&&shot.projectile.Exists();bool impact=false;Vector3 pos=new Vector3(0,0,0);if(exists){pos=shot.projectile.Position;if(!all){impact=Function.Call<bool>("HAS_OBJECT_COLLIDED_WITH_ANYTHING",shot.projectile);float ground=World.GetGroundZ(pos);if(Math.Abs(ground-pos.Z)<8&&pos.Z<=ground+.1f){impact=true;pos.Z=ground+.1f;}if(!impact&&Game.GameTime<shot.expires){shot.projectile.Velocity=new Vector3(shot.direction.X*40,shot.direction.Y*40,shot.direction.Z*40);continue;}}shot.projectile.Delete();}if(!all&&exists){World.AddExplosion(pos,ExplosionType.Rocket,1f,true,false,0f);Log("Rocket exploded");Ped p=Player.Character;if(p!=null&&p.Exists()&&(p.Position-pos).Length()<5&&Game.GameTime>=fallUntil)KnockDown(p,1500);}rocketShots.RemoveAt(i);}}
 void RestoreRocket(){if(!restoringRocket)return;if(launcherProp!=null&&launcherProp.Exists())launcherProp.Delete();launcherProp=null;Ped p=Player.Character;if(p!=null&&p.Exists()){Function.Call("DISABLE_PLAYER_FIRING",Player,false);Function.Call("SET_CHAR_CURRENT_WEAPON_VISIBLE",p,true);p.BlockWeaponSwitching=false;p.Weapons.RocketLauncher.Ammo=previousRocketAmmo;p.Weapons[previousWeapon].Select();}restoringRocket=false;rocketsLeft=0;}
 static float HeadHeight(Ped p){return p.GetBonePosition(Bone.Head).Z-p.Position.Z;}
 void CleanupCars(bool all){
  int now=Game.GameTime;Ped p=Player.Character;List<Command> retry=new List<Command>();
  for(int i=cars.Count-1;i>=0;i--){
   AttackCar a=cars[i];bool exists=a.car!=null&&a.car.Exists(),driverExists=a.driver!=null&&a.driver.Exists()&&a.driver.isAlive;
   if(!all&&exists&&driverExists&&now<a.expires){
    if(now>=a.retaskAt){a.retaskAt=now+2000;Function.Call("TASK_CAR_MISSION_PED_TARGET",a.driver,a.car,p,4,22.0f,2,2,1);}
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
