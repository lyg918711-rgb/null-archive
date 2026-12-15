// Only successful exits are recorded. A missed escape in Level ! leads to 14
// but never counts as a route, even on a later visit after a successful run.
export const exits={
  0:{lab:'红色 EXIT',11:'D01 区北墙的蓝光'},
  5:{9:'前台月牙钥匙与右廊木门','!':'左廊锅炉房检修门'},
  9:{11:'三个路口后的斑马线',10:'第二路口旁的 FIELD 小径',94:'第一路口后左侧的 MOTION 门廊'},
  10:{11:'沿土路前行 288 米',5:'红谷仓里的旅馆后门'},
  11:{33:'商场分机 033',5:'旅馆分机 005',9:'住宅街分机 009',10:'麦田后街分机 010'},
  14:{lab:'接受乐园的挽留'},
  23:{lab:'基苗前哨的空心树'},
  33:{11:'初始中庭的太阳门',end:'闭店后二楼东侧员工通道'},
  37:{fun:'拱顶蓄水厅的天窗梯子'},
  94:{0:'王座厅定格试炼',9:'标有 09 的住宅'},
  188:{lab:'三段广播解锁南翼紧急出口'},
  3999:{lab:'交单后的玻璃门'},
  end:{3999:'执行 TRUEEND.EXE'},
  fun:{warehouse:'等候室绿色 EXIT','!':'等候室红色感叹号门'},
  '!':Object.fromEntries(['0','11','37','fun','aero'].map(id=>[id,'标记门随机切出'])),
  aero:{plaza:'天空环游终点'},
};
export const destination=id=>({lab:'实验室',warehouse:'充气城仓库',plaza:'玻璃广场',end:'The End',aero:'AERO',fun:'Level Fun'})[id]??'Level '+id;
export function routeText(id,known){
  if(!Object.hasOwn(exits,id))return '没有这层的路线记录。';
  if(id==='!')return '标记门随机通往 ' + Object.keys(exits[id]).map(to =>
    (known.has('!>'+to)?'✓ ':'◇ ')+destination(to)).join('、') + '。被追上会进入 14。';
  return Object.entries(exits[id]).map(([to,hint])=>
    (known.has(id+'>'+to)?'✓ ':'◇ ')+hint+' → '+destination(to)).join('　');
}

