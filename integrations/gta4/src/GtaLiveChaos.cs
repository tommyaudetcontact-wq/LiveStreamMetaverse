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
 public sealed class Command { public long seq; public string kind; public string name; public int cents; public string platform; public string giftName; public int quantity; public bool test; }
 public sealed class Envelope { public Command[] commands; }
 sealed class AttackCar { public Vehicle car; public Ped driver; public int expires; public bool hit; public int retaskAt; }
 readonly string folder=Environment.GetEnvironmentVariable("METAVERSE_GTA_STATE")??Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"LiveStreamMetaverse","gta4");
 readonly JavaScriptSerializer json=new JavaScriptSerializer();
 readonly Queue<Command> waiting=new Queue<Command>();
 readonly List<AttackCar> cars=new List<AttackCar>();
 readonly List<Command> recent=new List<Command>();
 readonly Dictionary<string,int> totals=new Dictionary<string,int>();
 long hudSerial; string announcement=""; int announcementUntil;
 bool active; long cursor; int pollAt,statusAt,drunkAt,busyUntil,rocketsLeft,nextRocket,rocketEnd,wantedUntil;
 Weapon previousWeapon; int previousRocketAmmo,previousWanted,rocketTimeout; bool restoringRocket,rocketPending;
 bool hasRoute; Vector3 routeTarget; float routeStartDistance,routeDistance,routePercent; int routeAt,fallUntil;
 string last="Prêt · téléphone ouvert + L (secours F10)";
 public GtaLiveChaos(){
  Directory.CreateDirectory(folder);json.MaxJsonLength=4000000;Interval=30;
  try{long.TryParse(File.ReadAllText(Path.Combine(folder,"cursor.txt")),out cursor);}catch{}
  BindPhoneNumber("5485550100",new PhoneDialDelegate(Toggle));
  Tick+=Update;KeyDown+=Key;PerFrameDrawing+=Draw;
  Log("Loaded; phone + L / F10; cursor="+cursor);WriteStatus();
 }
 void Log(string text){try{File.AppendAllText(Path.Combine(folder,"mod.log"),DateTime.UtcNow.ToString("s")+" "+text+Environment.NewLine);}catch{}}
 void Atomic(string file,string text){string path=Path.Combine(folder,file),temp=path+".mod-tmp";File.WriteAllText(temp,text);if(File.Exists(path))File.Replace(temp,path,null);else File.Move(temp,path);}
 void WriteStatus(){try{Atomic("status.json",json.Serialize(new { active=active,heartbeat=(long)(DateTime.UtcNow-new DateTime(1970,1,1)).TotalMilliseconds,cursor=cursor,message=last,waiting=waiting.Count,rockets=rocketsLeft,wantedRemainingMs=Math.Max(0,wantedUntil-Game.GameTime) }));}catch(Exception ex){Log("Status: "+ex.Message);}}
 void Key(object sender,GTA.KeyEventArgs e){
  if(e.Key==Keys.F10){Toggle();return;}
  if(e.Key==Keys.L){Pointer task=new Pointer(typeof(int));if(Function.Call<bool>("GET_MOBILE_PHONE_TASK_SUB_TASK",Player.Character,task))Toggle();}
 }
 void Toggle(){
  if(Game.isMultiplayer){Game.DisplayText("Metaverse : mode histoire seulement.",3000);return;}
  active=!active;if(active){hasRoute=false;routeAt=0;}last=active?"LIVE ACTIF · saoul et invincible":"LIVE DÉSACTIVÉ";
  if(!active){RestoreRocket();Ped p=Player.Character;if(p!=null&&p.Exists()){p.Invincible=false;p.MakeProofTo(false,false,false,false,false);p.CanBeDraggedOutOfVehicle=true;Function.Call("SET_PED_IS_DRUNK",p,false);Function.Call("SET_PLAYER_INVINCIBLE",Player,false);}if(wantedUntil>0){Player.WantedLevel=previousWanted;wantedUntil=0;}CleanupCars(true);}
  WriteStatus();Game.DisplayText(last,3000);Log(last);
 }
 void Poll(){
  try{string path=Path.Combine(folder,"commands.json");if(!File.Exists(path))return;Envelope list=json.Deserialize<Envelope>(File.ReadAllText(path));if(list==null||list.commands==null)return;
   long newest=cursor;foreach(Command c in list.commands){
    if(c.seq>hudSerial){hudSerial=c.seq;if(!c.test){recent.Insert(0,c);if(recent.Count>3)recent.RemoveAt(3);string key=Clean(c.name,22)+" ["+Clean(c.platform,8)+"]";if(!totals.ContainsKey(key))totals[key]=0;totals[key]+=c.cents;}}
    if(c.seq<=newest)continue;if(c.kind!="fall"&&c.kind!="car"&&c.kind!="rockets"&&c.kind!="wanted")continue;waiting.Enqueue(c);newest=c.seq;}
   // Cursor advances only after native execution, not while merely buffering.
  }catch(IOException){}catch(Exception ex){Log("Poll: "+ex.Message);}
 }
 void Update(object sender,EventArgs e){
  try{
   int now=Game.GameTime;
   if(now>=statusAt){statusAt=now+1000;WriteStatus();}
   if(!active||Game.isMultiplayer)return;
   Ped p=Player.Character;if(p==null||!p.Exists()||!p.isAlive)return;
   p.Invincible=true;p.MakeProofTo(true,true,true,true,true);p.CanBeDraggedOutOfVehicle=false;
   Function.Call("SET_PLAYER_INVINCIBLE",Player,true);
   if(p.Health<500)p.Health=500;
   if(now>=drunkAt){drunkAt=now+500;Function.Call("SET_PED_IS_DRUNK",p,true);}
   if(now>=routeAt){routeAt=now+250;UpdateRoute(p);}
   // Break the arrest task before it can reach the busted transition; do not turn police off.
   if(Function.Call<bool>("IS_PLAYER_BEING_ARRESTED")){
    Function.Call("CLEAR_CHAR_TASKS_IMMEDIATELY",p);Function.Call("SET_PLAYER_CONTROL",Player,true);p.ForceRagdoll(1200,false);Log("Arrest interrupted");
   }
   if(wantedUntil>0){if(now<wantedUntil){Player.WantedLevel=6;Function.Call("APPLY_WANTED_LEVEL_CHANGE_NOW",Player);}else{wantedUntil=0;Player.WantedLevel=previousWanted;last="Poursuite forcée terminée";}}
   if(restoringRocket){
    if(rocketPending&&p.Weapons.RocketLauncher.Ammo==0){rocketPending=false;rocketsLeft--;Log("Confirmed rocket; remaining="+rocketsLeft);}
    if(rocketsLeft>0&&now>=nextRocket&&(!rocketPending||now>=nextRocket+1200)){
     p.Weapons.RocketLauncher.Ammo=1;p.Weapons.RocketLauncher.Select();
     Vector3 direction=Game.DefaultCamera.Direction,origin=p.Position;
     Vector3 target=new Vector3(origin.X+direction.X*100,origin.Y+direction.Y*100,origin.Z+1+direction.Z*100);
     Function.Call("SET_PLAYER_CONTROL",Player,false);
     Function.Call("TASK_SHOOT_AT_COORD",p,target.X,target.Y,target.Z,2000,3);rocketPending=true;nextRocket=now+1000;Log("Rocket task; remaining="+rocketsLeft);
    }
    if(now>=rocketEnd&&rocketsLeft==0)RestoreRocket();
    else if(now>=rocketTimeout){Log("Rocket safety timeout; unshot="+rocketsLeft);RestoreRocket();last="Tirs interrompus par le jeu; consulte mod.log";}
   }
   CleanupCars(false);
   if(now>=pollAt){pollAt=now+250;RefreshHudAndQueue();}
   if(now<busyUntil||restoringRocket||waiting.Count==0)return;
   Command c=waiting.Peek();Execute(c,p,now);waiting.Dequeue();cursor=c.seq;Atomic("cursor.txt",cursor.ToString());WriteStatus();
  }catch(Exception ex){Log(ex.ToString());last="Erreur du mod : voir mod.log";busyUntil=Game.GameTime+2000;}
 }
 void Execute(Command c,Ped p,int now){
  string name=(c.name??"Anonyme").Replace("~","");if(name.Length>32)name=name.Substring(0,32);
  if(c.kind=="fall"){p.ForceRagdoll(3000,false);fallUntil=now+3000;busyUntil=now+4500;last=name+" · chute !";}
  if(c.kind=="car"){
   if(p.isInVehicle()){last="Voiture en attente : descends du véhicule";throw new InvalidOperationException(last);}
   Vector3 spawn=p.GetOffsetPosition(new Vector3(0,19,0));
   Vehicle car=World.CreateVehicle(new Model("blista"),spawn);if(car==null||!car.Exists())throw new Exception("Chargement voiture impossible");
   car.Heading=p.Heading+180;Ped driver=car.CreatePedOnSeat(VehicleSeat.Driver);
   if(driver==null||!driver.Exists()){car.Delete();throw new Exception("Chargement conducteur impossible");}
   driver.BlockPermanentEvents=true;car.Speed=15;
   Function.Call("TASK_CAR_MISSION_PED_TARGET",driver,car,p,4,22.0f,2,2,1);
   cars.Add(new AttackCar{car=car,driver=driver,expires=now+30000,retaskAt=now+2000});busyUntil=now+30000;last=name+" · voiture pendant 30 secondes !";
  }
  if(c.kind=="rockets"){
   previousWeapon=p.Weapons.CurrentType;previousRocketAmmo=p.Weapons.RocketLauncher.Ammo;
   p.Weapons.RocketLauncher.Ammo=5;p.Weapons.RocketLauncher.Select();p.BlockWeaponSwitching=true;
   restoringRocket=true;rocketPending=false;rocketsLeft=5;nextRocket=now+500;rocketEnd=now+5000;rocketTimeout=now+20000;busyUntil=rocketEnd;last=name+" · 5 roquettes !";
  }
  if(c.kind=="wanted"){if(wantedUntil<=now)previousWanted=Player.WantedLevel;wantedUntil=Math.Max(now,wantedUntil)+300000;Player.WantedLevel=6;last=name+" · 6 étoiles pendant 5 minutes !";}
  announcement=GiftLine(c)+" - "+last.Substring(Math.Min(last.Length,name.Length+3));announcementUntil=now+6000;
  Log("Executed #"+c.seq+" "+c.kind+" "+c.cents+" cents");Game.DisplayText(announcement,5000);
 }
 void RefreshHudAndQueue(){if(waiting.Count==0){Poll();return;}try{Envelope list=json.Deserialize<Envelope>(File.ReadAllText(Path.Combine(folder,"commands.json")));if(list==null||list.commands==null)return;foreach(Command c in list.commands){if(c.seq<=hudSerial)continue;hudSerial=c.seq;if(c.test)continue;recent.Insert(0,c);if(recent.Count>3)recent.RemoveAt(3);string key=Clean(c.name,22)+" ["+Clean(c.platform,8)+"]";if(!totals.ContainsKey(key))totals[key]=0;totals[key]+=c.cents;}}catch(IOException){}}
 static string Clean(string value,int max){string s=(value??"").Replace("~","").Replace("\r"," ").Replace("\n"," ");return s.Length>max?s.Substring(0,max-1)+"…":s;}
 static string Money(int cents){return (cents/100.0).ToString("0.00",System.Globalization.CultureInfo.InvariantCulture)+" $ jeu";}
 static string GiftLine(Command c){return (c.test?"TEST · ":"")+Clean(c.name??"Anonyme",20)+" · "+Math.Max(1,c.quantity)+"x "+Clean(c.giftName??"Don",20)+" · "+Money(c.cents);}
 static float Horizontal(Vector3 a,Vector3 b){float x=a.X-b.X,y=a.Y-b.Y;return (float)Math.Sqrt(x*x+y*y);}
 void UpdateRoute(Ped p){Blip waypoint=Game.GetWaypoint();if(waypoint==null||!waypoint.Exists()){hasRoute=false;return;}Vector3 target=waypoint.Position;routeDistance=Horizontal(p.Position,target);if(!hasRoute||Horizontal(target,routeTarget)>2){routeTarget=target;routeStartDistance=Math.Max(8,routeDistance);hasRoute=true;}routePercent=routeDistance<=8?100:Math.Max(0,Math.Min(100,100*(1-routeDistance/routeStartDistance)));}
 static string TimeLeft(int until){int seconds=Math.Max(0,(int)Math.Ceiling((until-Game.GameTime)/1000.0));return (seconds/60)+":"+(seconds%60).ToString("00");}
 void Draw(object sender,GraphicsEventArgs e){
  if(!active||Game.isMultiplayer)return;
  e.Graphics.Scaling=FontScaling.ScreenUnits;
  e.Graphics.DrawRectangle(new RectangleF(0.018f,0.035f,0.40f,0.425f),Color.FromArgb(180,12,18,27));
  e.Graphics.DrawText("METAVERSE LIVE · DERNIERS DONS",0.03f,0.045f,Color.Gold);
  for(int i=0;i<recent.Count;i++)e.Graphics.DrawText(GiftLine(recent[i]),0.03f,0.08f+i*0.028f,Color.White);
  if(recent.Count==0)e.Graphics.DrawText("En attente des premiers dons…",0.03f,0.08f,Color.White);
  e.Graphics.DrawText("TOP 3 DONATEURS · VALEUR DE JEU",0.03f,0.175f,Color.Gold);
  List<KeyValuePair<string,int>> top=new List<KeyValuePair<string,int>>(totals);top.Sort(delegate(KeyValuePair<string,int> a,KeyValuePair<string,int> b){return b.Value.CompareTo(a.Value);});
  for(int i=0;i<Math.Min(3,top.Count);i++)e.Graphics.DrawText((i+1)+". "+top[i].Key+" · "+Money(top[i].Value),0.03f,0.21f+i*0.028f,Color.White);
  e.Graphics.DrawText(hasRoute?"TRAJET : "+routePercent.ToString("0")+" % · "+routeDistance.ToString("0")+" m du repère":"TRAJET : place ton repère sur la carte",0.03f,0.305f,Color.LightGreen);
  e.Graphics.DrawText("IVRESSE ACTIVE · "+waiting.Count+" don(s) en attente",0.03f,0.335f,Color.White);
  List<string> effects=new List<string>();if(fallUntil>Game.GameTime)effects.Add("Chute "+TimeLeft(fallUntil));foreach(AttackCar a in cars)if(a.expires>Game.GameTime)effects.Add("Voiture "+TimeLeft(a.expires));if(restoringRocket)effects.Add("Roquettes "+TimeLeft(rocketEnd)+" · "+rocketsLeft+" à tirer");if(wantedUntil>Game.GameTime)effects.Add("6 étoiles "+TimeLeft(wantedUntil));
  for(int i=0;i<effects.Count;i++)e.Graphics.DrawText(effects[i],0.03f,0.365f+i*0.028f,Color.Gold);
  if(effects.Count==0)e.Graphics.DrawText("Aucun effet de don en cours",0.03f,0.365f,Color.White);
  if(Game.GameTime<announcementUntil)e.Graphics.DrawText(Clean(announcement,100),0.03f,0.475f,Color.Gold);
 }
 void RestoreRocket(){if(!restoringRocket)return;Ped p=Player.Character;if(p!=null&&p.Exists()){Function.Call("CLEAR_CHAR_TASKS",p);Function.Call("SET_PLAYER_CONTROL",Player,true);p.BlockWeaponSwitching=false;p.Weapons.RocketLauncher.Ammo=previousRocketAmmo;p.Weapons[previousWeapon].Select();}restoringRocket=false;rocketPending=false;rocketsLeft=0;}
 void CleanupCars(bool all){int now=Game.GameTime;for(int i=cars.Count-1;i>=0;i--){AttackCar a=cars[i];if(!all&&now<a.expires){if(a.car!=null&&a.car.Exists()){if(a.driver!=null&&a.driver.Exists()&&now>=a.retaskAt){a.retaskAt=now+2000;Function.Call("TASK_CAR_MISSION_PED_TARGET",a.driver,a.car,Player.Character,4,22.0f,2,2,1);}if(!a.hit){Vector3 d=a.car.Position-Player.Character.Position;if(d.Length()<4.5f){a.hit=true;Player.Character.ForceRagdoll(3500,false);fallUntil=now+3500;busyUntil=Math.Max(busyUntil,now+4000);}}}continue;}if(a.driver!=null&&a.driver.Exists())a.driver.Delete();if(a.car!=null&&a.car.Exists()&&!Player.Character.isInVehicle(a.car))a.car.Delete();cars.RemoveAt(i);}}
}
