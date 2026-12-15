export const explorations = {
  9: { name:'Level 9', title:'午夜郊区', description:'沿箭头穿过三个路口，或从 FIELD 路牌转入麦田。留意左侧青色门廊。', track:'level11', load:()=>import('./suburb.js') },
  10: { name:'Level 10', title:'丰饶', description:'沿土路持续前行，留意风车和远处的城市。红谷仓还有一道后门。', track:'sky', load:()=>import('./harvest.js') },
  33: { name:'Level 33', title:'无尽商场', description:'上二楼查看导览牌，记住入口中庭的喷泉和二楼东侧的员工通道。', track:'level94', load:()=>import('./mall.js') },
  5: { name:'Level 5', title:'恐怖旅馆', description:'从前台领取钥匙，在右廊寻找对应的门锁。左廊通往锅炉房。', track:'level188', load:()=>import('./hotel.js') },
  end: { name:'The End', title:'终点', description:'从退书抽屉找回目录卡，在服务台恢复电子馆藏。', track:'level0', load:()=>import('./library.js') },
  3999: { name:'Level 3999', title:'复古街机厅', description:'在兑票台领单，集齐三枚印章后交单离开。', track:'fun', load:()=>import('./arcade.js') },
};
